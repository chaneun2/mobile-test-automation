import express from 'express';
import { spawn } from 'child_process';
import { readdir, mkdir, readFile } from 'fs/promises';
import { writeFileSync, unlinkSync } from 'fs';
import { join, dirname } from 'path';
import { tmpdir, homedir } from 'os';
import { fileURLToPath } from 'url';
import ExcelJS from 'exceljs';
import { existsSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

/**
 * ── Microsoft Graph API — Teams 자동 리포팅 ──────────────────────
 *
 * [전체 흐름]
 *   all:daily 완료
 *     → /api/combined-report (POST)
 *     → 엑셀 생성 (Desktop/QA_daily/전체_일일점검_*.xlsx)
 *     → sendToTeams()
 *         ① getGraphToken()          : 사용자 access_token 발급 (refresh_token 사용)
 *         ② uploadToTeamsChannel()   : 엑셀 파일을 채널 SharePoint에 업로드
 *         ③ postChannelMessage()     : PASS/FAIL 카운트 + 파일 링크를 채널에 게시
 *
 * [인증 방식]
 *   - ChannelMessage.Send 권한은 애플리케이션 권한이 없음 → Delegated(위임) 권한만 존재
 *   - 따라서 사용자 토큰이 필요 → get-teams-token.ts 로 1회 로그인 후 refresh_token 발급
 *   - refresh_token은 .env의 TEAMS_REFRESH_TOKEN에 저장, 사용 시마다 자동 갱신(90일 연장)
 *
 * [.env 필수 항목]
 *   TENANT_ID, CLIENT_ID, CLIENT_SECRET   : Azure AD 앱 등록 정보
 *   TEAMS_TEAM_ID, TEAMS_CHANNEL_ID       : 대상 팀/채널 ID
 *   TEAMS_REFRESH_TOKEN                   : get-teams-token.ts 로 발급한 토큰
 *   TEAMS_FAIL_THRESHOLD                  : all:daily 조기 중단 임계값 (기본 5)
 */

/**
 * Microsoft Graph API용 access_token 발급
 *   - TEAMS_REFRESH_TOKEN 있음 → 사용자 토큰 (ChannelMessage.Send 가능)
 *   - 없음 → client credentials fallback (파일 업로드만 가능, 메시지 전송 불가)
 */
async function getGraphToken(): Promise<string> {
  const { TENANT_ID, CLIENT_ID, CLIENT_SECRET, TEAMS_REFRESH_TOKEN } = process.env;

  if (TEAMS_REFRESH_TOKEN) {
    // Public client 앱이므로 client_secret 없이 refresh_token만으로 갱신
    const body = new URLSearchParams({
      grant_type:    'refresh_token',
      client_id:     CLIENT_ID!,
      refresh_token: TEAMS_REFRESH_TOKEN,
      scope:         'https://graph.microsoft.com/ChannelMessage.Send https://graph.microsoft.com/Files.ReadWrite.All offline_access',
    });
    const res  = await fetch(`https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    const data = await res.json() as any;
    if (data.access_token) {
      // 갱신된 refresh_token을 메모리에 반영 (재시작 전까지 유효, 재시작 시 .env 값 재로드)
      if (data.refresh_token) process.env.TEAMS_REFRESH_TOKEN = data.refresh_token;
      return data.access_token;
    }
    console.warn('[Teams] refresh_token 갱신 실패, client_credentials로 fallback:', data);
  }

  // fallback: client credentials — ChannelMessage.Send 미지원으로 메시지 전송 시 403 발생
  const body = new URLSearchParams({
    grant_type:    'client_credentials',
    client_id:     CLIENT_ID!,
    client_secret: CLIENT_SECRET!,
    scope:         'https://graph.microsoft.com/.default',
  });
  const res  = await fetch(`https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const data = await res.json() as any;
  if (!data.access_token) throw new Error(`토큰 오류: ${JSON.stringify(data)}`);
  return data.access_token;
}

/**
 * 엑셀 파일을 Teams 채널의 SharePoint 문서 라이브러리에 업로드
 * Graph API: GET /teams/{id}/channels/{id}/filesFolder → PUT /drives/{id}/items/{id}:/{name}:/content
 * 반환값: 업로드된 파일의 SharePoint webUrl
 */
async function uploadToTeamsChannel(token: string, fileBuffer: Buffer, fileName: string): Promise<string> {
  const { TEAMS_TEAM_ID: teamId, TEAMS_CHANNEL_ID: channelId } = process.env;

  const folderRes = await fetch(
    `https://graph.microsoft.com/v1.0/teams/${teamId}/channels/${channelId}/filesFolder`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  const folder = await folderRes.json() as any;
  const driveId  = folder.parentReference?.driveId;
  const folderId = folder.id;
  if (!driveId || !folderId) throw new Error(`파일 폴더 조회 실패: ${JSON.stringify(folder)}`);

  // 25 MB 이하 단순 업로드 (QA 리포트 Excel 크기에 충분)
  const uploadRes = await fetch(
    `https://graph.microsoft.com/v1.0/drives/${driveId}/items/${folderId}:/${encodeURIComponent(fileName)}:/content`,
    {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/octet-stream' },
      body: new Uint8Array(fileBuffer),
    },
  );
  const uploaded = await uploadRes.json() as any;
  if (!uploaded.webUrl) throw new Error(`파일 업로드 실패: ${JSON.stringify(uploaded)}`);
  return uploaded.webUrl;
}

/**
 * Teams 채널에 점검 결과 메시지 게시
 * Graph API: POST /teams/{id}/channels/{id}/messages
 * 메시지 형식: 제목 + PASS/FAIL 총합 + 실패 항목 (또는 전체 통과) + 파일 링크
 */
async function postChannelMessage(
  token: string,
  summary: string,
  fileUrl: string,
  counts: { pass: number; fail: number; total: number },
): Promise<void> {
  const { TEAMS_TEAM_ID: teamId, TEAMS_CHANNEL_ID: channelId } = process.env;

  const lines     = summary.split('\n');
  const title     = lines[0] ?? '';
  const failItems = lines.slice(2).join('<br/>');
  const failColor = '#d13438';

  const html = `
<h3>${title}</h3>
<p style="color:#605e5c;font-size:0.85em">* 해당 게시물은 AI 활용한 자동 리포팅으로 일부 결과 값이 상이할 수 있습니다.</p>
<table>
  <tr>
    <td style="padding:4px 16px 4px 0"><b>✅ PASS</b></td>
    <td style="color:#107c10;font-size:1.2em"><b>${counts.pass}건</b></td>
  </tr>
  <tr>
    <td style="padding:4px 16px 4px 0"><b>❌ FAIL</b></td>
    <td style="color:${failColor};font-size:1.2em"><b>${counts.fail}건</b></td>
  </tr>
  <tr>
    <td style="padding:4px 16px 4px 0">전체</td>
    <td>${counts.total}건</td>
  </tr>
</table>
${failItems ? `<p style="color:${failColor}">${failItems}</p>` : '<p style="color:#107c10">🎉 전체 통과</p>'}
<p><a href="${fileUrl}">📎 엑셀 리포트 열기</a></p>`;

  const res = await fetch(
    `https://graph.microsoft.com/v1.0/teams/${teamId}/channels/${channelId}/messages`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: { contentType: 'html', content: html } }),
    },
  );
  if (!res.ok) throw new Error(`메시지 전송 실패: ${res.status} ${await res.text()}`);
}

/**
 * Teams 전송 진입점 — 파일 업로드 + 메시지 게시를 순차 실행
 * /api/combined-report 완료 후 호출됨
 */
async function sendToTeams(
  filePath: string,
  summary: string,
  counts: { pass: number; fail: number; total: number },
): Promise<void> {
  const required = ['TENANT_ID', 'CLIENT_ID', 'CLIENT_SECRET', 'TEAMS_TEAM_ID', 'TEAMS_CHANNEL_ID'];
  if (required.some(k => !process.env[k])) {
    console.log('[Teams] 환경변수 미설정 — 전송 스킵');
    return;
  }
  const token      = await getGraphToken();
  const fileBuffer = await readFile(filePath);
  const fileName   = filePath.split('/').pop()!;
  const fileUrl    = await uploadToTeamsChannel(token, fileBuffer, fileName);
  await postChannelMessage(token, summary, fileUrl, counts);
  console.log(`[Teams] 전송 완료: ${fileUrl}`);
}


const PORT = 3000;
const app = express();
app.use(express.json());

// "로그인_일일점검" 큐의 스크립트 id → TC 문서(일일점검_TC)의 TC_ID 매핑
// TC 문서의 Log 번호를 자동화 스크립트 번호와 동일하게 맞춰뒀기 때문에
// (Log_11.ts → TC의 Log_11, Log_12, Log_13, Log_14), 새 스크립트를 추가할 땐
// TC 문서에도 같은 번호로 행을 만들고, 여러 TC를 한 번에 검증하는 그룹 스크립트라면
// 여기에 이어지는 번호들을 나열해주면 됨.
// all:daily 각 테스트 후 누적 실패 수 조회 → 임계값 이상이면 프로세스 종료
const _abortChk = `_R=$(curl -sf --max-time 5 -X POST http://localhost:3000/api/daily-fail-check 2>/dev/null); case "$_R" in *abort*true*) exit 99;; esac`;
const _t = (file: string) => `node --import tsx/esm ${file}; ${_abortChk}`;

const DAILY_LOGIN_TC_MAP: Record<string, string[]> = {
  'log:01': ['Log_01'],
  'log:02': ['Log_02'],
  'log:03': ['Log_03', 'Log_04', 'Log_05'],
  'log:10': ['Log_10'],
  'log:11': ['Log_11', 'Log_12', 'Log_13', 'Log_14'],
  'log:16': ['Log_16', 'Log_17'],
  'log:20': ['Log_20'],
  'log:21': ['Log_21'],
  'log:22': ['Log_22'],
  'log:23': ['Log_23'],
};

const TC_TEMPLATE_PATH = join(homedir(), 'Documents', 'health_check_Report', '_template', '일일점검_TC_template.xlsx');

// TC 문서의 로그인 파트 전체 범위(Log_01~Log_23). "로그인_일일점검" 큐가 커버하지
// 못하는 번호(Log_06~09, Log_15, Log_18, Log_19 등)는 이번 실행에서 아예 돌지
// 않은 것이므로 ABORTED로 표시한다.
const ALL_LOGIN_TC_IDS = Array.from({ length: 23 }, (_, i) => `Log_${String(i + 1).padStart(2, '0')}`);

const SCRIPTS: Record<string, { name: string; cmd: string[]; hidden?: boolean }> = {
  'test:credit-card': { hidden: true, name: '신용카드 신청', cmd: ['node', '--import', 'tsx/esm', 'credit-card/credit_card_test.ts'] },
  'test:pay':         { hidden: true, name: 'Pay 결제',     cmd: ['node', '--import', 'tsx/esm', 'Pay/pay.ts'] },
  'test:menu':        { hidden: true, name: '전체메뉴 (전체)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/menu_test.ts'] },
  'test:menu:card':   { hidden: true, name: '전체메뉴 - 카드 탭',   cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|카드 탭',   '05.Menu/menu_test.ts'] },
  'test:menu:finance':  { hidden: true, name: '전체메뉴 - 금융 탭',  cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|금융 탭',  '05.Menu/menu_test.ts'] },
  'test:menu:benefits': { hidden: true, name: '전체메뉴 - 혜택 탭',  cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|혜택 탭',  '05.Menu/menu_test.ts'] },
  'test:menu:social':   { hidden: true, name: '전체메뉴 - 사회공헌 탭', cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|사회공헌 탭', '05.Menu/menu_test.ts'] },
  'test:menu:mystore':  { hidden: true, name: '전체메뉴 - 내 가게 탭', cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|내 가게 탭', '05.Menu/menu_test.ts'] },

  // ── 02.Login ──────────────────────────────────────────────────
  'log:test': {
    name: '전체 테스트(로그인+메뉴) — 팀즈 전송 없음',
    cmd: ['sh', '-c', [
      // 이전 실행 결과 전체 삭제 (all:daily와 동일 범위)
      `rm -rf reporter/Log_* reporter/menu reporter/Menu_00 ${Array.from({ length: 75 }, (_, i) => `reporter/Menu_${String(i + 1).padStart(2, '0')}`).join(' ')}`,
      // Log_01~23 순차 실행
      ...Array.from({ length: 23 }, (_, i) => `node --import tsx/esm 02.Login/Log_${String(i + 1).padStart(2, '0')}.ts`),
      // 전체메뉴 초기화(Menu_00) + 75개 순차 실행
      `node --import tsx/esm 05.Menu/Menu_00.ts`,
      ...Array.from({ length: 75 }, (_, i) => `node --import tsx/esm 05.Menu/Menu_${String(i + 1).padStart(2, '0')}.ts`),
    ].join(' ; ')],
  },
  'log:01-23': {
    name: 'Log_06~23',
    cmd: ['sh', '-c', Array.from({ length: 18 }, (_, i) => `node --import tsx/esm 02.Login/Log_${String(i + 6).padStart(2, '0')}.ts`).join(' ; ')],
  },
  'log:17-23': {
    name: 'Log_15~23 (테스트)',
    cmd: ['sh', '-c', Array.from({ length: 9 }, (_, i) => `node --import tsx/esm 02.Login/Log_${String(i + 15).padStart(2, '0')}.ts`).join(' ; ')],
  },
  'log:daily': {
    name: '로그인_일일점검',
    cmd: ['sh', '-c', Array.from({ length: 23 }, (_, i) => `node --import tsx/esm 02.Login/Log_${String(i + 1).padStart(2, '0')}.ts`).join(' ; ')],
  },
  /**
   * 일일점검 전체 실행 + Teams 자동 리포팅
   *
   * [실행 순서]
   *   1. reporter 폴더 초기화 (이전 실행 결과 누적 방지)
   *   2. 로그인 TC 23개 순차 실행 (02.Login/Log_01.ts ~ Log_23.ts) — 각 테스트 후 누적 fail 체크
   *   3. 전체메뉴 TC 76개 순차 실행 (05.Menu/Menu_00.ts ~ Menu_75.ts) — 각 테스트 후 누적 fail 체크
   *   ※ 누적 fail 5건 이상 시 자동 중단 (exit 99), 이 경우 Teams 전송 없이 엑셀만 생성
   *
   * [완료 후 — index.html에서 자동 트리거]
   *   → /api/combined-report (POST) 호출
   *   → 엑셀 생성 + Teams 채널 게시
   */
  'all:daily': {
    name: '일일점검(로그인+메뉴)_팀즈연동',
    cmd: ['sh', '-c', [
      // reporter 폴더 초기화 (Log_*, Menu_00~75, 구형 menu 폴더 모두 삭제)
      `rm -rf reporter/Log_* reporter/menu reporter/Menu_00 ${Array.from({ length: 75 }, (_, i) => `reporter/Menu_${String(i + 1).padStart(2, '0')}`).join(' ')}`,
      // 로그인 23개 순차 실행 — 각 테스트 후 누적 실패 수 확인, 5건 이상이면 중단
      ...Array.from({ length: 23 }, (_, i) => _t(`02.Login/Log_${String(i + 1).padStart(2, '0')}.ts`)),
      // 전체메뉴 초기화(Menu_00) + 75개 순차 실행
      _t(`05.Menu/Menu_00.ts`),
      ...Array.from({ length: 75 }, (_, i) => _t(`05.Menu/Menu_${String(i + 1).padStart(2, '0')}.ts`)),
    ].join(' ; ')],
  },
  // 아래는 "로그인_일일점검" 큐 실행용 (hidden:true)
  ...Object.fromEntries(Array.from({ length: 31 }, (_, i) => {
    const n = String(i + 1).padStart(2, '0');
    return [`log:${n}`, { hidden: true, name: `일일점검_로그인${i + 1}`, cmd: ['node', '--import', 'tsx/esm', `02.Login/Log_${n}.ts`] }];
  })),

  // ── 홈 화면 ────────────────────────────────────────────────────
  'test:home':          { hidden: true, name: '홈 화면 (전체)',      cmd: ['node', '--import', 'tsx/esm', 'home/home_test.ts'] },
  'test:home:header':   { hidden: true, name: '홈 화면 - 헤더 기능', cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '홈 화면 랜딩|헤더 기능',          'home/home_test.ts'] },
  'test:home:quickmenu':{ hidden: true, name: '홈 화면 - 퀵메뉴',   cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '홈 화면 랜딩|홈 퀵메뉴',          'home/home_test.ts'] },
  'test:home:tabs':     { hidden: true, name: '홈 화면 - 하단 탭',  cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '홈 화면 랜딩|하단 탭 네비게이션', 'home/home_test.ts'] },

  // ── MY 탭 ───────────────────────────────────────────────────────
  'test:my':            { hidden: true, name: 'MY 탭 (전체)',     cmd: ['node', '--import', 'tsx/esm', 'my/my_test.ts'] },
  'test:my:memberinfo': { hidden: true, name: 'MY 탭 - 회원 정보', cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', 'MY 탭 진입|회원 정보', 'my/my_test.ts'] },
  'test:my:support':    { hidden: true, name: 'MY 탭 - 고객지원',  cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', 'MY 탭 진입|고객지원',  'my/my_test.ts'] },
  'test:my:settings':   { hidden: true, name: 'MY 탭 - 앱 설정',  cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', 'MY 탭 진입|앱 설정',   'my/my_test.ts'] },

  // ── 고객지원 ────────────────────────────────────────────────────
  'test:cs':         { hidden: true, name: '고객지원 (전체)',       cmd: ['node', '--import', 'tsx/esm', 'cs/cs_test.ts'] },
  'test:cs:channel': { hidden: true, name: '고객지원 - 상담 채널', cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '고객지원 진입|상담 채널', 'cs/cs_test.ts'] },
  'test:cs:faq':     { hidden: true, name: '고객지원 - FAQ',       cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '고객지원 진입|FAQ',      'cs/cs_test.ts'] },
  'test:cs:emergency': { hidden: true, name: '고객지원 - 긴급 기능', cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '고객지원 진입|긴급 기능', 'cs/cs_test.ts'] },

  // ── 05.Menu 일일점검 ────────────────────────────────────────────
  'menu:daily': {
    name: '전체메뉴_일일점검',
    cmd: ['sh', '-c', [
      // 실행 전 메뉴 reporter 초기화
      `rm -rf reporter/menu reporter/Menu_00 ${Array.from({ length: 75 }, (_, i) => `reporter/Menu_${String(i + 1).padStart(2, '0')}`).join(' ')}`,
      'node --import tsx/esm 05.Menu/Menu_00.ts',
      'node --import tsx/esm 05.Menu/Menu_01.ts',
      'node --import tsx/esm 05.Menu/Menu_02.ts',
      'node --import tsx/esm 05.Menu/Menu_03.ts',
      'node --import tsx/esm 05.Menu/Menu_04.ts',
      'node --import tsx/esm 05.Menu/Menu_05.ts',
      'node --import tsx/esm 05.Menu/Menu_06.ts',
      'node --import tsx/esm 05.Menu/Menu_07.ts',
      'node --import tsx/esm 05.Menu/Menu_08.ts',
      'node --import tsx/esm 05.Menu/Menu_09.ts',
      'node --import tsx/esm 05.Menu/Menu_10.ts',
      'node --import tsx/esm 05.Menu/Menu_11.ts',
      'node --import tsx/esm 05.Menu/Menu_12.ts',
      'node --import tsx/esm 05.Menu/Menu_13.ts',
      'node --import tsx/esm 05.Menu/Menu_14.ts',
      'node --import tsx/esm 05.Menu/Menu_15.ts',
      'node --import tsx/esm 05.Menu/Menu_16.ts',
      'node --import tsx/esm 05.Menu/Menu_17.ts',
      'node --import tsx/esm 05.Menu/Menu_18.ts',
      'node --import tsx/esm 05.Menu/Menu_19.ts',
      'node --import tsx/esm 05.Menu/Menu_20.ts',
      'node --import tsx/esm 05.Menu/Menu_21.ts',
      'node --import tsx/esm 05.Menu/Menu_22.ts',
      'node --import tsx/esm 05.Menu/Menu_23.ts',
      'node --import tsx/esm 05.Menu/Menu_24.ts',
      'node --import tsx/esm 05.Menu/Menu_25.ts',
      'node --import tsx/esm 05.Menu/Menu_26.ts',
      'node --import tsx/esm 05.Menu/Menu_27.ts',
      'node --import tsx/esm 05.Menu/Menu_28.ts',
      'node --import tsx/esm 05.Menu/Menu_29.ts',
      'node --import tsx/esm 05.Menu/Menu_30.ts',
      'node --import tsx/esm 05.Menu/Menu_31.ts',
      'node --import tsx/esm 05.Menu/Menu_32.ts',
      'node --import tsx/esm 05.Menu/Menu_33.ts',
      'node --import tsx/esm 05.Menu/Menu_34.ts',
      'node --import tsx/esm 05.Menu/Menu_35.ts',
      'node --import tsx/esm 05.Menu/Menu_36.ts',
      'node --import tsx/esm 05.Menu/Menu_37.ts',
      'node --import tsx/esm 05.Menu/Menu_38.ts',
      'node --import tsx/esm 05.Menu/Menu_39.ts',
      'node --import tsx/esm 05.Menu/Menu_40.ts',
      'node --import tsx/esm 05.Menu/Menu_41.ts',
      'node --import tsx/esm 05.Menu/Menu_42.ts',
      'node --import tsx/esm 05.Menu/Menu_43.ts',
      'node --import tsx/esm 05.Menu/Menu_44.ts',
      'node --import tsx/esm 05.Menu/Menu_45.ts',
      'node --import tsx/esm 05.Menu/Menu_46.ts',
      'node --import tsx/esm 05.Menu/Menu_47.ts',
      'node --import tsx/esm 05.Menu/Menu_48.ts',
      'node --import tsx/esm 05.Menu/Menu_49.ts',
      'node --import tsx/esm 05.Menu/Menu_50.ts',
      'node --import tsx/esm 05.Menu/Menu_51.ts',
      'node --import tsx/esm 05.Menu/Menu_52.ts',
      'node --import tsx/esm 05.Menu/Menu_53.ts',
      'node --import tsx/esm 05.Menu/Menu_54.ts',
      'node --import tsx/esm 05.Menu/Menu_55.ts',
      'node --import tsx/esm 05.Menu/Menu_56.ts',
      'node --import tsx/esm 05.Menu/Menu_57.ts',
      'node --import tsx/esm 05.Menu/Menu_58.ts',
      'node --import tsx/esm 05.Menu/Menu_59.ts',
      'node --import tsx/esm 05.Menu/Menu_60.ts',
      'node --import tsx/esm 05.Menu/Menu_61.ts',
      'node --import tsx/esm 05.Menu/Menu_62.ts',
      'node --import tsx/esm 05.Menu/Menu_63.ts',
      'node --import tsx/esm 05.Menu/Menu_64.ts',
      'node --import tsx/esm 05.Menu/Menu_65.ts',
      'node --import tsx/esm 05.Menu/Menu_66.ts',
      'node --import tsx/esm 05.Menu/Menu_67.ts',
      'node --import tsx/esm 05.Menu/Menu_68.ts',
      'node --import tsx/esm 05.Menu/Menu_69.ts',
      'node --import tsx/esm 05.Menu/Menu_70.ts',
      'node --import tsx/esm 05.Menu/Menu_71.ts',
      'node --import tsx/esm 05.Menu/Menu_72.ts',
      'node --import tsx/esm 05.Menu/Menu_73.ts',
      'node --import tsx/esm 05.Menu/Menu_74.ts',
      'node --import tsx/esm 05.Menu/Menu_75.ts',
    ].join(' ; ')],
  },
  'menu:resume-29': {
    name: '전체메뉴_1번부터 이어서',
    cmd: ['sh', '-c', [
      ...Array.from({ length: 75 }, (_, i) => `node --import tsx/esm 05.Menu/Menu_${String(i + 1).padStart(2, '0')}.ts`),
    ].join(' ; ')],
  },

  'menu:01': { hidden: true, name: 'Menu_01. 내 카드 실적·혜택 (카드 > 이용내역)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_01.ts'] },
  'menu:02': { hidden: true, name: 'Menu_02. 이용대금명세서 (카드 > 이용내역)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_02.ts'] },
  'menu:03': { hidden: true, name: 'Menu_03. 결제예정금액 (카드 > 이용내역)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_03.ts'] },
  'menu:04': { hidden: true, name: 'Menu_04. 이용내역(매출전표) (카드 > 이용내역)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_04.ts'] },
  'menu:05': { hidden: true, name: 'Menu_05. 입금내역 (카드 > 이용내역)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_05.ts'] },
  'menu:06': { hidden: true, name: 'Menu_06. 교통·하이패스 이용내역 (카드 > 이용내역)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_06.ts'] },
  'menu:07': { hidden: true, name: 'Menu_07. 정기결제 (카드 > 이용내역)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_07.ts'] },
  'menu:08': { hidden: true, name: 'Menu_08. 플랜할인 (카드 > 이용내역)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_08.ts'] },
  'menu:09': { hidden: true, name: 'Menu_09. 서류발급신청 (카드 > 이용내역)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_09.ts'] },
  'menu:10': { hidden: true, name: 'Menu_10. 즉시결제 (카드 > 이용금액 결제)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_10.ts'] },
  'menu:11': { hidden: true, name: 'Menu_11. Weekly 자동결제 (카드 > 이용금액 결제)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_11.ts'] },
  'menu:12': { hidden: true, name: 'Menu_12. 분할납부 (카드 > 이용금액 결제)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_12.ts'] },
  'menu:13': { hidden: true, name: 'Menu_13. LOCA 나누기 (카드 > 이용금액 결제)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_13.ts'] },
  'menu:14': { hidden: true, name: 'Menu_14. 일부결제금액이월약정(리볼빙) (카드 > 이용금액 결제)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_14.ts'] },
  'menu:15': { hidden: true, name: 'Menu_15. 이용한도 (카드 > 이용금액 결제)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_15.ts'] },
  'menu:16': { hidden: true, name: 'Menu_16. 특별한도 (카드 > 이용금액 결제)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_16.ts'] },
  'menu:17': { hidden: true, name: 'Menu_17. 신용카드 (카드 > 카드 신청)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_17.ts'] },
  'menu:18': { hidden: true, name: 'Menu_18. 체크카드 (카드 > 카드 신청)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_18.ts'] },
  'menu:19': { hidden: true, name: 'Menu_19. 가족카드 (카드 > 카드 신청)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_19.ts'] },
  'menu:20': { hidden: true, name: 'Menu_20. 상품권·기프트카드 (카드 > 카드 신청)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_20.ts'] },
  'menu:21': { hidden: true, name: 'Menu_21. 티니카드(용돈카드) (카드 > 카드 신청)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_21.ts'] },
  'menu:22': { hidden: true, name: 'Menu_22. 분실신고 (카드 > 카드분실)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_22.ts'] },
  'menu:23': { hidden: true, name: 'Menu_23. 분실신고 해제 (카드 > 카드분실)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_23.ts'] },
  'menu:24': { hidden: true, name: 'Menu_24. 카드재발급 (카드 > 카드분실)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_24.ts'] },
  'menu:25': { hidden: true, name: 'Menu_25. 보유카드조회 (카드 > 내 카드 정보)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_25.ts'] },
  'menu:26': { hidden: true, name: 'Menu_26. 발급상황 조회 (카드 > 내 카드 정보)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_26.ts'] },
  'menu:27': { hidden: true, name: 'Menu_27. 카드 사용등록 (카드 > 내 카드 정보)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_27.ts'] },
  'menu:28': { hidden: true, name: 'Menu_28. 결제일 변경 (카드 > 내 카드 정보)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_28.ts'] },
  'menu:29': { hidden: true, name: 'Menu_29. 결제계좌 변경 (카드 > 내 카드 정보)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_29.ts'] },
  'menu:30': { hidden: true, name: 'Menu_30. 가상계좌 신청·조회 (카드 > 내 카드 정보)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_30.ts'] },
  'menu:31': { hidden: true, name: 'Menu_31. 명세서 수령방법 (카드 > 내 카드 정보)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_31.ts'] },
  'menu:32': { hidden: true, name: 'Menu_32. 알림 서비스 (카드 > 내 카드 정보)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_32.ts'] },
  'menu:33': { hidden: true, name: 'Menu_33. 알림 설정 (카드 > 내 카드 정보)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_33.ts'] },
  'menu:34': { hidden: true, name: 'Menu_34. 해외 이용 (카드 > 내 카드 정보)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_34.ts'] },
  'menu:35': { hidden: true, name: 'Menu_35. 카드 해지 (카드 > 내 카드 정보)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_35.ts'] },
  'menu:36': { hidden: true, name: 'Menu_36. 장기카드대출 (금융 > LOCA MONEY)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_36.ts'] },
  'menu:37': { hidden: true, name: 'Menu_37. 단기카드대출 (금융 > LOCA MONEY)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_37.ts'] },
  'menu:38': { hidden: true, name: 'Menu_38. 대환대출 (금융 > LOCA MONEY)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_38.ts'] },
  'menu:39': { hidden: true, name: 'Menu_39. 신용대출 내역조회 (금융 > LOCA MONEY)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_39.ts'] },
  'menu:40': { hidden: true, name: 'Menu_40. 리스케줄(기간변경) (금융 > LOCA MONEY)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_40.ts'] },
  'menu:41': { hidden: true, name: 'Menu_41. 오토할부 (금융 > 자동차 금융)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_41.ts'] },
  'menu:42': { hidden: true, name: 'Menu_42. 롯데렌터카 신차장기렌터카 (금융 > 자동차 금융)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_42.ts'] },
  'menu:43': { hidden: true, name: 'Menu_43. 신차일시불 (금융 > 자동차 금융)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_43.ts'] },
  'menu:44': { hidden: true, name: 'Menu_44. 신차카드할부 (금융 > 자동차 금융)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_44.ts'] },
  'menu:45': { hidden: true, name: 'Menu_45. 환승오토 할부유예 (금융 > 자동차 금융)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_45.ts'] },
  'menu:46': { hidden: true, name: 'Menu_46. 중고차일시불 (금융 > 자동차 금융)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_46.ts'] },
  'menu:47': { hidden: true, name: 'Menu_47. 중고차카드할부 (금융 > 자동차 금융)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_47.ts'] },
  'menu:48': { hidden: true, name: 'Menu_48. 즉시/직장인/사업자대출 내역조회 (금융 > 비회원 신용대출)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_48.ts'] },
  'menu:49': { hidden: true, name: 'Menu_49. 임대주택전세대출 (금융 > 일반대출)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_49.ts'] },
  'menu:50': { hidden: true, name: 'Menu_50. 로카숲투어 (혜택 > 로카 투어)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_50.ts'] },
  'menu:51': { hidden: true, name: 'Menu_51. 단독제휴 혜택 (혜택 > 로카 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_51.ts'] },
  'menu:52': { hidden: true, name: 'Menu_52. 혜택리포트 (혜택 > 로카 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_52.ts'] },
  'menu:53': { hidden: true, name: 'Menu_53. 캘린더 (혜택 > 로카 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_53.ts'] },
  'menu:54': { hidden: true, name: 'Menu_54. 로카쓰고 돌려받기 (혜택 > 로카 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_54.ts'] },
  'menu:55': { hidden: true, name: 'Menu_55. 쿠팡 행운박스 (혜택 > 로카 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_55.ts'] },
  'menu:56': { hidden: true, name: 'Menu_56. TOUCH (혜택 > 로카 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_56.ts'] },
  'menu:57': { hidden: true, name: 'Menu_57. 포인트 조회 (혜택 > 로카 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_57.ts'] },
  'menu:58': { hidden: true, name: 'Menu_58. 내 주변 혜택 (혜택 > 로카 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_58.ts'] },
  'menu:59': { hidden: true, name: 'Menu_59. 진행중 이벤트 (혜택 > 로카 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_59.ts'] },
  'menu:60': { hidden: true, name: 'Menu_60. 친구에게 카드추천(이벤트) (혜택 > 이벤트)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_60.ts'] },
  'menu:61': { hidden: true, name: 'Menu_61. 로카파트너스 (혜택 > 로카 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_61.ts'] },
  'menu:62': { hidden: true, name: 'Menu_62. LGU+ 5G 무제한 요금제 (혜택 > 로카 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_62.ts'] },
  'menu:63': { hidden: true, name: 'Menu_63. 롯데멤버스 카드 L.POINT 미리적립 (혜택 > 로카 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_63.ts'] },
  'menu:64': { hidden: true, name: 'Menu_64. 티빙 이용권 (혜택 > 로카 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_64.ts'] },
  'menu:65': { hidden: true, name: 'Menu_65. 신용카드 동반성장상품권 (혜택 > 정부지원 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_65.ts'] },
  'menu:66': { hidden: true, name: 'Menu_66. 국가바우처 (혜택 > 정부지원 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_66.ts'] },
  'menu:67': { hidden: true, name: 'Menu_67. 교육급여바우처 (혜택 > 정부지원 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_67.ts'] },
  'menu:68': { hidden: true, name: 'Menu_68. 경차유류세환급 (혜택 > 정부지원 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_68.ts'] },
  'menu:69': { hidden: true, name: 'Menu_69. 소상공인 경영안정 바우처 (혜택 > 정부지원 혜택)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_69.ts'] },
  'menu:70': { hidden: true, name: 'Menu_70. 항공 (혜택 > 디지로카 트래블)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_70.ts'] },
  'menu:71': { hidden: true, name: 'Menu_71. 호텔 (혜택 > 디지로카 트래블)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_71.ts'] },
  'menu:72': { hidden: true, name: 'Menu_72. 렌터카 (혜택 > 디지로카 트래블)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_72.ts'] },
  'menu:73': { hidden: true, name: 'Menu_73. 포인트 기부 (사회공헌)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_73.ts'] },
  'menu:74': { hidden: true, name: 'Menu_74. 띵크어스 (사회공헌)', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_74.ts'] },
  'menu:75': { hidden: true, name: 'Menu_75. 내 가게 Selly 홈 (내 가게(Selly))', cmd: ['node', '--import', 'tsx/esm', '05.Menu/Menu_75.ts'] },
};

type Run = {
  scriptId: string;
  logs: string[];
  done: boolean;
  exitCode: number | null;
  startedAt: number;
  proc?: import('child_process').ChildProcess;
};

const runs = new Map<string, Run>();

app.get('/', (_req, res) => {
  res.sendFile(join(__dirname, 'index.html'));
});

app.get('/api/scripts', (_req, res) => {
  res.json(
    Object.entries(SCRIPTS)
      .filter(([, s]) => !s.hidden)
      .map(([id, s]) => ({ id, name: s.name }))
  );
});

app.post('/api/run/:scriptId', (req, res) => {
  const { scriptId } = req.params;
  const script = SCRIPTS[scriptId];
  if (!script) {
    res.status(404).json({ error: 'Unknown script' });
    return;
  }

  const runId = `${scriptId}-${Date.now()}`;
  const run: Run = { scriptId, logs: [], done: false, exitCode: null, startedAt: Date.now() };
  runs.set(runId, run);

  const {
    name = '', birth = '', sex = '', cardpw = '', pw = '', pw2 = '', mobile = '',
    phone = '', jumin = '', cardno = '', expiry = '', cvc = '',
    userid = '', userpw = '', userpw2 = '',
  } = req.body ?? {};

  const userInfoFile = join(tmpdir(), `qa-user-${runId}.json`);
  writeFileSync(userInfoFile, JSON.stringify({ name, birth, sex, cardpw, pw, pw2, mobile, phone, jumin, cardno, expiry, cvc, userid, userpw, userpw2 }));

  const env = { ...process.env, USER_INFO_FILE: userInfoFile };
  const proc = spawn(script.cmd[0], script.cmd.slice(1), { cwd: ROOT, env, detached: true });
  proc.unref();
  run.proc = proc;

  proc.stdout.on('data', (data: Buffer) => run.logs.push(data.toString()));
  proc.stderr.on('data', (data: Buffer) => run.logs.push(data.toString()));
  proc.on('close', (code) => {
    run.done = true;
    run.exitCode = code;
    try { unlinkSync(userInfoFile); } catch {}
    setTimeout(() => runs.delete(runId), 10 * 60 * 1000);
  });

  res.json({ runId });
});



// all:daily 실행 중 각 테스트 완료 후 호출 — 누적 실패 임계값 초과 시 중단 신호 반환
app.post('/api/daily-fail-check', async (_req, res) => {
  const threshold = parseInt(process.env.TEAMS_FAIL_THRESHOLD ?? '5', 10);
  const suites = await readdir(REPORTER_DIR).catch(() => [] as string[]);
  let failCount = 0;
  for (const suite of suites) {
    const files = await readdir(join(REPORTER_DIR, suite, 'failures')).catch(() => [] as string[]);
    failCount += files.filter(f => f.endsWith('.png')).length;
  }

  if (failCount >= threshold) {
    console.log(`[daily-fail-check] 누적 실패 ${failCount}건 — 자동화 중단`);
    res.json({ abort: true, failCount });
  } else {
    res.json({ abort: false, failCount });
  }
});

app.post('/api/stop/:runId', (req, res) => {
  const run = runs.get(req.params.runId);
  if (!run) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  if (run.proc && !run.done && run.proc.pid) {
    try { process.kill(-run.proc.pid, 'SIGKILL'); } catch {}
  }
  res.json({ ok: true });
});

// SSE: streams logs for a given runId
app.get('/api/stream/:runId', (req, res) => {
  const run = runs.get(req.params.runId);
  if (!run) {
    res.status(404).end();
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  let idx = 0;

  const flush = () => {
    while (idx < run.logs.length) {
      const text = run.logs[idx++];
      res.write(`data: ${JSON.stringify({ type: 'log', text })}\n\n`);
    }
    if (run.done) {
      res.write(`data: ${JSON.stringify({ type: 'done', exitCode: run.exitCode })}\n\n`);
      clearInterval(timer);
      res.end();
    }
  };

  const timer = setInterval(flush, 150);
  flush();

  req.on('close', () => clearInterval(timer));
});

const REPORTER_DIR = join(ROOT, 'reporter');

function parseArtifact(filename: string) {
  const m = filename.match(/^(.+)_(\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2})\.png$/);
  if (!m) return { scenario: filename.replace(/\.png$/, ''), timestamp: '' };
  const scenario = m[1].replace(/_/g, ' ').trim();
  const timestamp = m[2].replace('_', ' ').replace(/-(\d{2})-(\d{2})$/, ':$1:$2') + ' KST';
  return { scenario, timestamp };
}

// reporter/{suite}/failures/*.png 전체 집계
app.get('/api/artifacts', async (_req, res) => {
  try {
    const suites = await readdir(REPORTER_DIR).catch(() => [] as string[]);
    const all: object[] = [];
    for (const suite of suites) {
      const failDir = join(REPORTER_DIR, suite, 'failures');
      const files = await readdir(failDir).catch(() => [] as string[]);
      for (const f of files) {
        if (!f.endsWith('.png')) continue;
        const logFile = f.replace(/\.png$/, '.log');
        const hasLog  = existsSync(join(failDir, logFile));
        all.push({
          name: f,
          suite,
          url: `/reporter/${encodeURIComponent(suite)}/failures/${encodeURIComponent(f)}`,
          logUrl: hasLog ? `/reporter/${encodeURIComponent(suite)}/failures/${encodeURIComponent(logFile)}` : null,
          ...parseArtifact(f),
        });
      }
    }
    const sorted = (all as any[])
      .sort((a, b) => b.name.localeCompare(a.name))
      .slice(0, 50)
      .map((item, i) => ({ idx: i + 1, ...item }));
    res.json(sorted);
  } catch {
    res.json([]);
  }
});

app.get('/reporter/:suite/failures/:filename', (req, res) => {
  const file = join(REPORTER_DIR,
    decodeURIComponent(req.params.suite),
    'failures',
    decodeURIComponent(req.params.filename));
  if (req.params.filename.endsWith('.log'))
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.sendFile(file);
});

// reporter 파일 단건 삭제 (screenshots / failures 공용)
app.delete('/api/reporter/:suite/:type/:filename', async (req, res) => {
  const { unlink } = await import('fs/promises');
  const { suite, type, filename } = req.params;
  if (type !== 'screenshots' && type !== 'failures') {
    res.status(400).json({ error: 'Invalid type' }); return;
  }
  const file = join(REPORTER_DIR, decodeURIComponent(suite), type, decodeURIComponent(filename));
  try {
    await unlink(file);
    await unlink(file.replace(/\.png$/, '.log')).catch(() => {});
    res.json({ ok: true });
  } catch {
    res.status(404).json({ error: 'File not found' });
  }
});

// ── Reporter ──────────────────────────────────────────────────

function parseMenuScreenshot(filename: string) {
  const m = filename.match(/^menu_(.+)_(\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2})\.png$/);
  if (!m) return null;
  const labelPart = m[1];
  const timestamp = m[2].replace('_', ' ').replace(/-(\d{2})-(\d{2})$/, ':$1:$2') + ' KST';
  const sep = labelPart.indexOf('_');
  if (sep === -1) return null;
  const tab = labelPart.slice(0, sep);
  const item = labelPart.slice(sep + 1).replace(/_/g, ' ');
  return { tab, item, timestamp, filename };
}

// reporter/*/screenshots + reporter/*/failures 통합
app.get('/api/reporter', async (_req, res) => {
  try {
    const suites = await readdir(REPORTER_DIR).catch(() => [] as string[]);
    const all: any[] = [];

    for (const suite of suites) {
      // screenshots
      const ssDir   = join(REPORTER_DIR, suite, 'screenshots');
      const ssFiles = await readdir(ssDir).catch(() => [] as string[]);
      for (const f of ssFiles.filter(f => f.endsWith('.png'))) {
        const menuP = parseMenuScreenshot(f);
        const item  = menuP ? `${menuP.tab} › ${menuP.item}` : parseArtifact(f).scenario;
        const timestamp = menuP ? menuP.timestamp : parseArtifact(f).timestamp;
        const logFile = f.replace(/\.png$/, '.log');
        const logUrl  = existsSync(join(ssDir, logFile))
          ? `/reporter/${encodeURIComponent(suite)}/screenshots/${encodeURIComponent(logFile)}`
          : null;
        all.push({ suite, type: 'screenshot', item, result: 'PASS', timestamp, filename: f,
          url: `/reporter/${encodeURIComponent(suite)}/screenshots/${encodeURIComponent(f)}`, logUrl });
      }
      // failures
      const failDir   = join(REPORTER_DIR, suite, 'failures');
      const failFiles = await readdir(failDir).catch(() => [] as string[]);
      for (const f of failFiles.filter(f => f.endsWith('.png'))) {
        const p = parseArtifact(f);
        const logFile = f.replace(/\.png$/, '.log');
        const logUrl  = existsSync(join(failDir, logFile))
          ? `/reporter/${encodeURIComponent(suite)}/failures/${encodeURIComponent(logFile)}`
          : null;
        all.push({ suite, type: 'failure', item: p.scenario, result: 'FAIL',
          timestamp: p.timestamp, filename: f,
          url: `/reporter/${encodeURIComponent(suite)}/failures/${encodeURIComponent(f)}`, logUrl });
      }
    }

    const sorted = all
      .sort((a, b) => {
        const ta = a.timestamp.replace(' KST', '') || '9999-99-99';
        const tb = b.timestamp.replace(' KST', '') || '9999-99-99';
        return ta < tb ? -1 : ta > tb ? 1 : 0;
      })
      .map((item, i) => ({ idx: i + 1, ...item }));
    res.json(sorted);
  } catch {
    res.json([]);
  }
});

app.get('/reporter/:suite/screenshots/:filename', (req, res) => {
  const file = join(REPORTER_DIR,
    decodeURIComponent(req.params.suite),
    'screenshots',
    decodeURIComponent(req.params.filename));
  if (req.params.filename.endsWith('.log'))
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.sendFile(file);
});

app.get('/api/artifacts-report.xlsx', async (_req, res) => {
  const suites = await readdir(REPORTER_DIR).catch(() => [] as string[]);
  const items: any[] = [];

  for (const suite of suites) {
    const failDir   = join(REPORTER_DIR, suite, 'failures');
    const failFiles = await readdir(failDir).catch(() => [] as string[]);
    for (const f of failFiles.filter(f => f.endsWith('.png'))) {
      const p = parseArtifact(f);
      items.push({ suite, item: p.scenario, result: 'FAIL', timestamp: p.timestamp,
        filename: f, filePath: join(failDir, f) });
    }
  }
  items.sort((a, b) => {
    const ta = a.timestamp.replace(' KST', '') || '9999-99-99';
    const tb = b.timestamp.replace(' KST', '') || '9999-99-99';
    return ta < tb ? -1 : ta > tb ? 1 : 0;
  });

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Fail 결과');
  ws.columns = [
    { header: '순번',      key: 'idx',       width: 6  },
    { header: '테스트',    key: 'suite',      width: 12 },
    { header: '항목명',    key: 'item',       width: 28 },
    { header: '결과',      key: 'result',     width: 8  },
    { header: '타임스탬프', key: 'timestamp',  width: 26 },
    { header: '스크린샷',  key: 'img',        width: 14 },
  ];
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).height = 18;

  for (const [i, item] of items.entries()) {
    const row = ws.addRow({ idx: i + 1, suite: item.suite, item: item.item, result: item.result, timestamp: item.timestamp });
    row.height = 120;
    row.alignment = { vertical: 'middle' };
    if (existsSync(item.filePath)) {
      const imageId = wb.addImage({ filename: item.filePath, extension: 'png' });
      ws.addImage(imageId, { tl: { col: 5, row: row.number - 1 }, ext: { width: 80, height: 160 } });
    }
  }

  const buf = await wb.xlsx.writeBuffer();
  res.setHeader('Content-Disposition', 'attachment; filename="artifacts-report.xlsx"');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
});

app.get('/api/reporter-report.xlsx', async (_req, res) => {
  const suites = await readdir(REPORTER_DIR).catch(() => [] as string[]);
  const items: any[] = [];

  for (const suite of suites) {
    const ssFiles = await readdir(join(REPORTER_DIR, suite, 'screenshots')).catch(() => [] as string[]);
    for (const f of ssFiles.filter(f => f.endsWith('.png'))) {
      const menuP = parseMenuScreenshot(f);
      const item = menuP ? `${menuP.tab} › ${menuP.item}` : parseArtifact(f).scenario;
      const timestamp = menuP ? menuP.timestamp : parseArtifact(f).timestamp;
      items.push({ suite, type: 'screenshot', item, result: 'PASS', timestamp, filename: f, filePath: join(REPORTER_DIR, suite, 'screenshots', f) });
    }
    const failFiles = await readdir(join(REPORTER_DIR, suite, 'failures')).catch(() => [] as string[]);
    for (const f of failFiles.filter(f => f.endsWith('.png'))) {
      const p = parseArtifact(f);
      items.push({ suite, type: 'failure', item: p.scenario, result: 'FAIL', timestamp: p.timestamp, filename: f, filePath: join(REPORTER_DIR, suite, 'failures', f) });
    }
  }
  items.sort((a, b) => {
    const ta = a.timestamp.replace(' KST', '') || '9999-99-99';
    const tb = b.timestamp.replace(' KST', '') || '9999-99-99';
    return ta < tb ? -1 : ta > tb ? 1 : 0;
  });

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('리포터');
  ws.columns = [
    { header: '순번',      key: 'idx',       width: 6  },
    { header: '테스트',    key: 'suite',      width: 12 },
    { header: '항목명',    key: 'item',       width: 28 },
    { header: '결과',      key: 'result',     width: 8  },
    { header: '타임스탬프', key: 'timestamp',  width: 26 },
    { header: '스크린샷',  key: 'img',        width: 14 },
  ];
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).height = 18;

  for (const [i, item] of items.entries()) {
    const row = ws.addRow({ idx: i + 1, suite: item.suite, item: item.item, result: item.result, timestamp: item.timestamp });
    row.height = 120;
    row.alignment = { vertical: 'middle' };
    if (existsSync(item.filePath)) {
      const imageId = wb.addImage({ filename: item.filePath, extension: 'png' });
      ws.addImage(imageId, { tl: { col: 5, row: row.number - 1 }, ext: { width: 80, height: 160 } });
    }
  }

  const buf = await wb.xlsx.writeBuffer();
  res.setHeader('Content-Disposition', 'attachment; filename="reporter-report.xlsx"');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
});

// "일일점검_TC" 문서 형식으로 결과를 채워서 health_check_Report에 오늘 날짜로 저장
// TC_TEMPLATE_PATH의 빈 템플릿을 불러와 TC_ID(A열) 기준으로 행을 찾은 뒤
// 테스트 결과(AOS) 열에 PASS/FAIL/ABORTED를 기입한다. 템플릿에 없는 파일이면 조용히 스킵.
// 이 템플릿 파일은 레거시 VML 셀 코멘트를 갖고 있어 exceljs가 로드 단계에서
// 에러를 내므로(worksheet-xform reconcile), 이 작업만 python(openpyxl) 스크립트에 위임한다.
function generateDailyLoginTcReport(items: { id: string; name: string; status: string }[]): Promise<string | null> {
  if (!existsSync(TC_TEMPLATE_PATH)) return Promise.resolve(null);

  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const outDir = join(homedir(), 'Documents', 'health_check_Report');
  const outPath = join(outDir, `일일점검_TC_v.1.8_${dateStr}.xlsx`);

  const results: { tcId: string; result: string }[] = [];
  const covered = new Set<string>();
  for (const item of items) {
    const tcIds = DAILY_LOGIN_TC_MAP[item.id];
    if (!tcIds) continue;
    const result = item.status === 'fail' ? 'FAIL' : 'PASS';
    for (const tcId of tcIds) {
      results.push({ tcId, result });
      covered.add(tcId);
    }
  }
  if (results.length === 0) return Promise.resolve(null);

  // 이번 큐에 없는 로그인 TC는 실행 자체가 안 된 것이므로 ABORTED 처리
  for (const tcId of ALL_LOGIN_TC_IDS) {
    if (!covered.has(tcId)) results.push({ tcId, result: 'ABORTED' });
  }

  return mkdir(outDir, { recursive: true }).then(() => new Promise((resolve) => {
    const proc = spawn('python3', [join(ROOT, 'dashboard', 'fill_tc_report.py')]);
    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', (d) => { stdout += d.toString(); });
    proc.stderr.on('data', (d) => { stderr += d.toString(); });
    proc.on('close', (code) => {
      if (code !== 0) {
        console.error('generateDailyLoginTcReport failed:', stderr);
        resolve(null);
        return;
      }
      try {
        const parsed = JSON.parse(stdout.trim());
        if (parsed.notFound?.length) {
          console.error('TC_ID를 찾지 못함:', parsed.notFound);
        }
        resolve(parsed.ok ? parsed.outputPath : null);
      } catch {
        resolve(null);
      }
    });
    proc.stdin.write(JSON.stringify({ templatePath: TC_TEMPLATE_PATH, outputPath: outPath, results }));
    proc.stdin.end();
  }));
}

// "로그인_일일점검" 큐 완료 후 결과 리포트를 로컬 파일로 저장
// (브라우저 다운로드가 아니라, 서버가 직접 파일시스템에 씀 - 로컬에서 도는 대시보드라 가능)
app.post('/api/daily-check-report', async (_req, res) => {
  type RI = { name: string; result: 'PASS' | 'FAIL'; timestamp: string; filePath?: string };
  const reportItems: RI[] = [];

  const suites = Array.from({ length: 31 }, (_, i) => `Log_${String(i + 1).padStart(2, '0')}`);

  for (const suite of suites) {
    const ssDir   = join(REPORTER_DIR, suite, 'screenshots');
    const failDir = join(REPORTER_DIR, suite, 'failures');
    const combined: RI[] = [];

    const ssPngs = (await readdir(ssDir).catch(() => [] as string[])).filter(f => f.endsWith('.png'));
    for (const f of ssPngs) {
      const { scenario, timestamp } = parseArtifact(f);
      combined.push({ name: scenario, result: 'PASS', timestamp });
    }

    const failPngs = (await readdir(failDir).catch(() => [] as string[])).filter(f => f.endsWith('.png'));
    for (const f of failPngs) {
      const { scenario, timestamp } = parseArtifact(f);
      combined.push({ name: scenario, result: 'FAIL', timestamp, filePath: join(failDir, f) });
    }

    combined.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    reportItems.push(...combined);
  }

  if (!reportItems.length) {
    res.json({ ok: false, error: '리포터 폴더에 결과가 없습니다.' });
    return;
  }

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('일일점검 결과');
  ws.columns = [
    { header: '순번',     key: 'idx',    width: 6  },
    { header: 'TC',       key: 'name',   width: 60 },
    { header: '결과',     key: 'result', width: 10 },
    { header: '스크린샷', key: 'img',    width: 16 },
  ];
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).height = 18;

  for (const [i, item] of reportItems.entries()) {
    const row = ws.addRow({ idx: i + 1, name: item.name, result: item.result });
    row.alignment = { vertical: 'middle' };

    if (item.result === 'FAIL' && item.filePath) {
      row.height = 120;
      const imageId = wb.addImage({ filename: item.filePath, extension: 'png' });
      ws.addImage(imageId, { tl: { col: 3, row: row.number - 1 }, ext: { width: 80, height: 160 } });
    }
  }

  const outDir = '/Users/n00260/Desktop/QA_daily';
  await mkdir(outDir, { recursive: true });

  const ts = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);
  const outPath = join(outDir, `로그인_일일점검_${ts}.xlsx`);
  await wb.xlsx.writeFile(outPath);

  const passCount = reportItems.filter(x => x.result === 'PASS').length;
  const failCount = reportItems.filter(x => x.result === 'FAIL').length;
  res.json({ ok: true, path: outPath, pass: passCount, fail: failCount });
});

/**
 * POST /api/combined-report
 *
 * all:daily 완료 후 index.html에서 자동 호출되는 합산 리포트 생성 엔드포인트
 *
 * [동작]
 *   1. reporter/Log_01~31 폴더를 순회하여 로그인 결과 수집 (suite당 1행, 최대 31행)
 *   2. reporter/Menu_01~75 폴더를 순회하여 메뉴 결과 수집 (suite당 1행, 최대 75행)
 *   3. ExcelJS로 2개 시트(로그인 점검 / 전체메뉴 점검) Excel 생성
 *      - PASS/FAIL 모두 스크린샷 셀에 이미지 첨부
 *   4. sendToTeams()로 파일 업로드 + 채널 메시지 게시
 *
 * [결과 판단 기준 (로그인/메뉴 공통)]
 *   - suite 폴더 없음          → 미실행, 스킵
 *   - failures/*.png 있음       → FAIL (가장 최근 파일을 스크린샷으로 첨부)
 *   - failures/*.png 없음       → PASS (screenshots/ 의 가장 최근 파일을 첨부)
 *
 * [TC명 결정]
 *   - 로그인 FAIL: 실패 파일명에서 parseArtifact()로 파싱
 *   - 로그인 PASS: Log_XX.ts 파일에서 첫 번째 test() 이름 파싱
 *   - 메뉴 전체:  SCRIPTS['menu:NN'].name 사용 (server.ts 내 hidden 스크립트 명칭)
 */
// sendTeams=true 를 명시한 경우(all:daily)에만 Teams 전송, 그 외 기본값은 스킵
app.post('/api/combined-report', async (req, res) => {
  const skipTeams = req.query.sendTeams !== 'true';
  type RI = { section: string; name: string; result: 'PASS' | 'FAIL'; filePath?: string };
  const loginItems: RI[] = [];
  const menuItems:  RI[] = [];

  // ── 로그인 (Log_01 ~ Log_31) — suite당 1행 ─────────────────────
  const loginSuites = Array.from({ length: 31 }, (_, i) => `Log_${String(i + 1).padStart(2, '0')}`);
  for (const suite of loginSuites) {
    const suiteDir = join(REPORTER_DIR, suite);
    if (!existsSync(suiteDir)) continue; // 폴더 없음 = 미실행 → 스킵
    const failDir  = join(suiteDir, 'failures');
    const failPngs = (await readdir(failDir).catch(() => [] as string[])).filter(f => f.endsWith('.png')).sort();

    let tcName = suite;
    if (failPngs.length > 0) {
      tcName = parseArtifact(failPngs[0]).scenario || suite;
    } else {
      // PASS: .ts 파일에서 첫 번째 test() 이름 파싱
      try {
        const src = await readFile(join(ROOT, '02.Login', `${suite}.ts`), 'utf-8');
        const m = src.match(/test\(['"`](.+?)['"`]/);
        if (m) tcName = m[1];
      } catch {}
    }

    if (failPngs.length > 0) {
      const latest = failPngs[failPngs.length - 1];
      loginItems.push({ section: '로그인', name: tcName, result: 'FAIL', filePath: join(failDir, latest) });
    } else {
      const ssDir  = join(suiteDir, 'screenshots');
      const ssPngs = (await readdir(ssDir).catch(() => [] as string[])).filter(f => f.endsWith('.png')).sort();
      const ssFile = ssPngs.length > 0 ? join(ssDir, ssPngs[ssPngs.length - 1]) : undefined;
      loginItems.push({ section: '로그인', name: tcName, result: 'PASS', filePath: ssFile });
    }
  }

  // ── 전체메뉴 (Menu_00 ~ Menu_75) — suite당 1행 ─────────────────
  const menuSuites = ['Menu_00', ...Array.from({ length: 75 }, (_, i) => `Menu_${String(i + 1).padStart(2, '0')}`) ];
  for (const suite of menuSuites) {
    const suiteDir = join(REPORTER_DIR, suite);
    if (!existsSync(suiteDir)) continue; // 실행 안 된 파일은 스킵
    const failDir  = join(suiteDir, 'failures');
    const failPngs = (await readdir(failDir).catch(() => [] as string[])).filter(f => f.endsWith('.png')).sort();
    const nn     = suite.replace('Menu_', '');
    const tcName = SCRIPTS[`menu:${nn}`]?.name || suite;
    if (failPngs.length > 0) {
      const latest = failPngs[failPngs.length - 1];
      menuItems.push({ section: '전체메뉴', name: tcName, result: 'FAIL', filePath: join(failDir, latest) });
    } else {
      const ssDir  = join(suiteDir, 'screenshots');
      const ssPngs = (await readdir(ssDir).catch(() => [] as string[])).filter(f => f.endsWith('.png')).sort();
      const ssFile = ssPngs.length > 0 ? join(ssDir, ssPngs[ssPngs.length - 1]) : undefined;
      menuItems.push({ section: '전체메뉴', name: tcName, result: 'PASS', filePath: ssFile });
    }
  }

  const allItems = [...loginItems, ...menuItems];
  if (!allItems.length) {
    res.json({ ok: false, error: '리포터 폴더에 결과가 없습니다.' });
    return;
  }

  // ── Excel (시트 2개) ──────────────────────────────────────────
  const wb = new ExcelJS.Workbook();
  for (const [sheetName, rows] of [['로그인 점검', loginItems], ['전체메뉴 점검', menuItems]] as const) {
    const ws = wb.addWorksheet(sheetName);
    ws.columns = [
      { header: '순번', key: 'idx',    width: 6  },
      { header: 'TC',   key: 'name',   width: 60 },
      { header: '결과', key: 'result', width: 10 },
      { header: '스크린샷', key: 'img', width: 16 },
    ];
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).height = 18;
    for (const [i, item] of (rows as RI[]).entries()) {
      const row = ws.addRow({ idx: i + 1, name: item.name, result: item.result });
      row.alignment = { vertical: 'middle' };
      if (item.filePath) {
        row.height = 120;
        const imageId = wb.addImage({ filename: item.filePath, extension: 'png' });
        ws.addImage(imageId, { tl: { col: 3, row: row.number - 1 }, ext: { width: 80, height: 160 } });
      }
    }
  }

  const outDir = '/Users/n00260/Desktop/QA_daily';
  await mkdir(outDir, { recursive: true });
  const ts      = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);
  const outPath = join(outDir, `전체_일일점검_${ts}.xlsx`);
  await wb.xlsx.writeFile(outPath);

  // ── Teams 전송 ────────────────────────────────────────────────
  const loginPass  = loginItems.filter(x => x.result === 'PASS').length;
  const loginFail  = loginItems.filter(x => x.result === 'FAIL').length;
  const menuPass   = menuItems.filter(x => x.result === 'PASS').length;
  const menuFail   = menuItems.filter(x => x.result === 'FAIL').length;
  const totalPass  = loginPass + menuPass;
  const totalFail  = loginFail + menuFail;
  const total      = allItems.length;

  const failedNames = allItems.filter(x => x.result === 'FAIL').map(x => `[${x.section}] ${x.name}`);
  const summary = [
    `[Automated Mobile App Test] 자동화 일일점검 결과 (${ts})`,
    failedNames.length > 0 ? `⚠️ 실패 항목:\n${failedNames.join('\n')}` : '',
  ].filter(Boolean).join('\n');

  if (!skipTeams) {
    try { await sendToTeams(outPath, summary, { pass: totalPass, fail: totalFail, total }); } catch (e) { console.warn('[Teams 전송 실패]', e); }
  }

  res.json({ ok: true, path: outPath, loginPass, loginFail, menuPass, menuFail, total });
});

app.listen(PORT, () => {
  console.log(`\n  QA 대시보드: http://localhost:${PORT}\n`);
});
