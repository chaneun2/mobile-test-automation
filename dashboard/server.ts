import express from 'express';
import { spawn } from 'child_process';
import { readdir, mkdir } from 'fs/promises';
import { writeFileSync, unlinkSync } from 'fs';
import { join, dirname } from 'path';
import { tmpdir, homedir } from 'os';
import { fileURLToPath } from 'url';
import ExcelJS from 'exceljs';
import { existsSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const PORT = 3000;
const app = express();
app.use(express.json());

// "로그인_일일점검" 큐의 스크립트 id → TC 문서(일일점검_TC)의 TC_ID 매핑
// TC 문서의 Log 번호를 자동화 스크립트 번호와 동일하게 맞춰뒀기 때문에
// (Log_11.ts → TC의 Log_11, Log_12, Log_13, Log_14), 새 스크립트를 추가할 땐
// TC 문서에도 같은 번호로 행을 만들고, 여러 TC를 한 번에 검증하는 그룹 스크립트라면
// 여기에 이어지는 번호들을 나열해주면 됨.
const DAILY_LOGIN_TC_MAP: Record<string, string[]> = {
  'log:01': ['Log_01'],
  'log:02': ['Log_02'],
  'log:03': ['Log_03', 'Log_04', 'Log_05'],
  'log:10': ['Log_10'],
  'log:11': ['Log_11', 'Log_12', 'Log_13', 'Log_14'],
  'log:16': ['Log_16', 'Log_17'],
  'log:20': ['Log_20'],
  'log:21': ['Log_21'],
};

const TC_TEMPLATE_PATH = join(homedir(), 'Documents', 'health_check_Report', '_template', '일일점검_TC_template.xlsx');

// TC 문서의 로그인 파트 전체 범위(Log_01~Log_21). "로그인_일일점검" 큐가 커버하지
// 못하는 번호(Log_06~09, Log_15, Log_18, Log_19 등)는 이번 실행에서 아예 돌지
// 않은 것이므로 ABORTED로 표시한다.
const ALL_LOGIN_TC_IDS = Array.from({ length: 21 }, (_, i) => `Log_${String(i + 1).padStart(2, '0')}`);

const SCRIPTS: Record<string, { name: string; cmd: string[]; hidden?: boolean }> = {
  'test:credit-card': {
    name: '신용카드 신청',
    cmd: ['node', '--import', 'tsx/esm', 'credit-card/credit_card_test.ts'],
  },
  'test:pay': {
    name: 'Pay 결제',
    cmd: ['node', '--import', 'tsx/esm', 'Pay/pay.ts'],
  },
  'test:menu': {
    name: '전체메뉴 (전체)',
    cmd: ['node', '--import', 'tsx/esm', 'menu/menu_test.ts'],
  },
  'test:menu:card': {
    name: '전체메뉴 - 카드 탭',
    cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|카드 탭', 'menu/menu_test.ts'],
  },
  'test:menu:finance': {
    name: '전체메뉴 - 금융 탭',
    cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|금융 탭', 'menu/menu_test.ts'],
  },
  'test:menu:benefits': {
    name: '전체메뉴 - 혜택 탭',
    cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|혜택 탭', 'menu/menu_test.ts'],
  },
  'test:menu:social': {
    name: '전체메뉴 - 사회공헌 탭',
    cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|사회공헌 탭', 'menu/menu_test.ts'],
  },
  'test:menu:mystore': {
    name: '전체메뉴 - 내 가게 탭',
    cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|내 가게 탭', 'menu/menu_test.ts'],
  },
  // ── 02.Login ──────────────────────────────────────────────────
  'log:daily': {
    name: '로그인_일일점검',
    cmd: ['sh', '-c', [
      'node --import tsx/esm 02.Login/Log_11.ts',
      'node --import tsx/esm 02.Login/Log_01.ts',
      'node --import tsx/esm 02.Login/Log_02.ts',
      'node --import tsx/esm 02.Login/Log_10.ts',
      'node --import tsx/esm 02.Login/Log_03.ts',
      'node --import tsx/esm 02.Login/Log_20.ts',
      'node --import tsx/esm 02.Login/Log_21.ts',
      'node --import tsx/esm 02.Login/Log_16.ts',
    ].join(' ; ')],
  },
  // 아래는 "로그인_일일점검" 큐 실행용으로만 쓰임 (카드로는 안 보임, hidden:true)
  'log:01': { hidden: true, name: 'Log_01. MO인증 실패 시, 얼럿 노출 확인', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_01.ts'] },
  'log:02': { hidden: true, name: 'Log_02. 휴인증 및 MO인증 후 카드 비밀번호 입력 확인', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_02.ts'] },
  'log:03': { hidden: true, name: 'Log_03~05. 간편번호→생체등록→관심사→홈', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_03.ts'] },
  'log:16': { hidden: true, name: 'Log_16~17. 간편번호 재설정 (오입력 5회→재설정 완료)', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_16.ts'] },
  // 'log:06': { name: 'Log_06. 카드인증(이름입력 오류)', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_06.ts'] },
  // 'log:07': { name: 'Log_07. 카드인증 간편번호 설정', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_07.ts'] },
  // 'log:08': { name: 'Log_08. 카드인증 생체인증 등록', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_08.ts'] },
  // 'log:09': { name: 'Log_09. 카드인증 생체인증 취소', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_09.ts'] },
  'log:10': { hidden: true, name: 'Log_10. 간편번호 설정 전 이탈 시, 얼럿 호출 확인', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_10.ts'] },
  'log:11': { hidden: true, name: 'Log_11~14. 아이디(휴대폰 인증)→정보입력→인증번호입력→비밀번호입력', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_11.ts'] },
  'log:15': { name: 'Log_15. 생체인증 로그인', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_15.ts'] },
  'log:18': { name: 'Log_18. 간편번호 재설정', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_18.ts'] },
  //'log:19': { name: 'Log_19. 간편번호 재설정 취소', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_19.ts'] },
  'log:20': { hidden: true, name: 'Log_20. 자동로그인', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_20.ts'] },
  'log:21': { hidden: true, name: 'Log_21. 로그아웃', cmd: ['node', '--import', 'tsx/esm', '02.Login/Log_21.ts'] },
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
    name = '', birth = '', sex = '', cardpw = '', pw = '', mobile = '',
    phone = '', jumin = '', cardno = '', expiry = '', cvc = '',
    userid = '', userpw = '', userpw2 = '',
  } = req.body ?? {};

  const userInfoFile = join(tmpdir(), `qa-user-${runId}.json`);
  writeFileSync(userInfoFile, JSON.stringify({ name, birth, sex, cardpw, pw, mobile, phone, jumin, cardno, expiry, cvc, userid, userpw, userpw2 }));

  const env = { ...process.env, USER_INFO_FILE: userInfoFile };
  const proc = spawn(script.cmd[0], script.cmd.slice(1), { cwd: ROOT, env });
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

app.delete('/api/run/:runId', (req, res) => {
  const run = runs.get(req.params.runId);
  if (!run) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  runs.delete(req.params.runId);
  res.json({ ok: true });
});

app.post('/api/stop/:runId', (req, res) => {
  const run = runs.get(req.params.runId);
  if (!run) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  if (run.proc && !run.done) {
    run.proc.kill('SIGTERM');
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

app.delete('/api/artifacts/:suite/:filename', async (req, res) => {
  const { unlink } = await import('fs/promises');
  const dir = join(REPORTER_DIR, decodeURIComponent(req.params.suite), 'failures');
  const file = join(dir, decodeURIComponent(req.params.filename));
  try {
    await unlink(file);
    await unlink(file.replace(/\.png$/, '.log')).catch(() => {});
    res.json({ ok: true });
  } catch {
    res.status(404).json({ error: 'File not found' });
  }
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
        all.push({ suite, type: 'screenshot', item, result: '완료', timestamp, filename: f,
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
      items.push({ suite, type: 'screenshot', item, result: '완료', timestamp, filename: f, filePath: join(REPORTER_DIR, suite, 'screenshots', f) });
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
app.post('/api/daily-check-report', async (req, res) => {
  const items: { id: string; name: string; status: string }[] = req.body?.items ?? [];

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('일일점검 결과');
  ws.columns = [
    { header: '순번',   key: 'idx',    width: 6  },
    { header: 'TC',     key: 'name',   width: 50 },
    { header: '결과',   key: 'result', width: 10 },
    { header: '스크린샷', key: 'img',  width: 16 },
  ];
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).height = 18;

  for (const [i, item] of items.entries()) {
    const isFail = item.status === 'fail';
    const row = ws.addRow({ idx: i + 1, name: item.name, result: isFail ? 'FAIL' : 'PASS' });
    row.alignment = { vertical: 'middle' };

    if (isFail) {
      // id 형식: 'log:11' → 리포터 폴더명 'Log_11'
      const suite = 'Log_' + item.id.split(':')[1];
      const failDir = join(REPORTER_DIR, suite, 'failures');
      const files = await readdir(failDir).catch(() => [] as string[]);
      // 파일명에 타임스탬프가 있어 문자열 정렬 = 시간순 정렬, 가장 최근(이번 실행) 것을 씀
      const pngs = files.filter(f => f.endsWith('.png')).sort();
      const latest = pngs[pngs.length - 1];
      if (latest) {
        const filePath = join(failDir, latest);
        row.height = 120;
        const imageId = wb.addImage({ filename: filePath, extension: 'png' });
        ws.addImage(imageId, { tl: { col: 3, row: row.number - 1 }, ext: { width: 80, height: 160 } });
      }
    }
  }

  const outDir = join(homedir(), 'Documents', 'health_check_Report');
  await mkdir(outDir, { recursive: true });

  const ts = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);
  const outPath = join(outDir, `로그인_일일점검_${ts}.xlsx`);
  await wb.xlsx.writeFile(outPath);

  const tcPath = await generateDailyLoginTcReport(items).catch(() => null);

  res.json({ ok: true, path: outPath, tcPath });
});

app.listen(PORT, () => {
  console.log(`\n  QA 대시보드: http://localhost:${PORT}\n`);
});
