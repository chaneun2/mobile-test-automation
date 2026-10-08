import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { flushLogs } from '../base.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCREENSHOTS_DIR = join(__dirname, '..', 'reporter', 'menu', 'screenshots');
mkdirSync(SCREENSHOTS_DIR, { recursive: true });

// ─────────────────────────────────────────────
// 전체메뉴 진입
// ─────────────────────────────────────────────

export async function enterFullMenu(driver: any) {
  console.log('[전체메뉴] 진입 중...');
  const menuBtn = await driver.$(
    '//androidx.compose.ui.platform.ComposeView[@resource-id="com.lcacApp:id/cv_main_header"]/android.view.View/android.view.View/android.view.View[5]'
  );
  await menuBtn.waitForDisplayed({ timeout: 5000 });
  await menuBtn.click();
  const tabEl = await driver.$('android=new UiSelector().text("카드")');
  await tabEl.waitForDisplayed({ timeout: 8000 });
  await driver.pause(3000); // WebView accessibility tree 빌드 대기
  console.log('[전체메뉴] ✓ 진입 완료');
}

// ─────────────────────────────────────────────
// content-desc 매핑
// ─────────────────────────────────────────────

const DESC_MAP: Record<string, string> = {
  '카드매니저': '카드매니저, 카드 실적·혜택 ',
};

function itemDesc(item: string): string {
  return DESC_MAP[item] ?? item;
}

// ─────────────────────────────────────────────
// 섹션 앵커 매핑 (item → 섹션 헤더 텍스트)
// 없으면 메뉴 최상단에서 바로 탐색
// ─────────────────────────────────────────────

const SECTION_ANCHOR: Record<string, string> = {
  // 카드 탭 - 이용금액 결제
  '즉시결제': '이용금액 결제',
  'Weekly 자동결제': '이용금액 결제',
  '분할납부': '이용금액 결제',
  'LOCA 나누기': '이용금액 결제',
  '일부결제금액이월약정(리볼빙)': '이용금액 결제',
  '이용한도': '이용금액 결제',
  '특별한도': '이용금액 결제',

  // 카드 탭 - 카드 신청
  '신용카드': '카드 신청',
  '체크카드': '카드 신청',
  '가족카드': '카드 신청',
  '상품권·기프트카드': '카드 신청',
  '티니카드(용돈카드)': '카드 신청',

  // 카드 탭 - 카드분실
  '분실신고': '카드분실',
  '분실신고 해제': '카드분실',
  '카드재발급': '카드분실',

  // 카드 탭 - 내 카드 정보
  '보유카드조회': '내 카드 정보',
  '발급상황 조회': '내 카드 정보',
  '카드 사용등록': '내 카드 정보',
  '결제일 변경': '내 카드 정보',
  '결제계좌 변경': '내 카드 정보',
  '가상계좌 신청·조회': '내 카드 정보',
  '명세서 수령방법': '내 카드 정보',
  '알림 서비스': '내 카드 정보',
  '알림 설정': '내 카드 정보',
  '해외 이용': '내 카드 정보',
  '카드 해지': '내 카드 정보',
  '카드 비밀번호 등록·변경': '내 카드 정보',

  // 금융 탭 - LOCA MONEY (카드 탭 이후 첫 섹션 → 카드 영역 건너뛰기용 앵커 필요)
  '금융 한눈에 보기': '금융 LOCA MONEY',
  '장기카드대출':     '금융 LOCA MONEY',
  '단기카드대출':     '금융 LOCA MONEY',
  '대환대출':         '금융 LOCA MONEY',
  '신용대출 내역조회': '금융 LOCA MONEY',
  '리스케줄(기간변경)': '금융 LOCA MONEY',

  // 금융 탭 - 자동차 금융
  '오토할부': '자동차 금융',
  '롯데렌터카 신차장기렌터카': '자동차 금융',
  '신차일시불': '자동차 금융',
  '신차카드할부': '자동차 금융',
  '환승오토 할부유예': '자동차 금융',
  '중고차일시불': '자동차 금융',
  '중고차카드할부': '자동차 금융',

  // 금융 탭 - 비회원 신용대출 / 일반대출
  '즉시/직장인/사업자대출 내역조회': '비회원 신용대출',
  '임대주택전세대출': '일반대출',

  // 혜택 탭 - 로카 투어 (금융 탭 이후 첫 섹션 → 앵커 필요)
  '로카숲투어': '로카 투어',

  // 혜택 탭 - 로카 혜택
  '혜택플러스':                      '로카 혜택',
  '혜택리포트':                      '로카 혜택',
  '캘린더':                          '로카 혜택',
  '로카쓰고 돌려받기':               '로카 혜택',
  '머니모아':                        '로카 혜택',
  'TOUCH':                           '로카 혜택',
  '포인트 조회':                     '로카 혜택',
  '내 주변 혜택':                    '로카 혜택',
  '진행중 이벤트':                   '로카 혜택',
  '띵 콘텐츠':                      '로카 혜택',
  '로카파트너스':                    '로카 혜택',
  'LGU+ 5G 무제한 요금제':           '로카 혜택',
  '롯데멤버스 카드 L.POINT 미리적립': '로카 혜택',
  '티빙 이용권':                     '로카 혜택',

  // 혜택 탭 - 정부지원 혜택
  '고유가 피해지원금':        '정부지원 혜택',
  '국가바우처':               '정부지원 혜택',
  '교육급여바우처':           '정부지원 혜택',
  '경차유류세환급':           '정부지원 혜택',
  '소상공인 경영안정 바우처': '정부지원 혜택',

  // 혜택 탭 - 디지로카 트래블
  '항공':   '디지로카 트래블',
  '호텔':   '디지로카 트래블',
  '렌터카': '디지로카 트래블',

  // 사회공헌 탭 - 사회공헌
  '포인트 기부': '사회공헌',
  '띵크어스':    '사회공헌',

  // 내 가게 탭 - 내 가게(Selly)
  '내 가게 Selly 홈': '내 가게(Selly)',
};

// 섹션 도달에 필요한 큰 스크롤 횟수 (메뉴 최상단 기준 절대값, 90% 스와이프)
// 전체메뉴 = 카드→금융→혜택→사회공헌→내가게 하나의 연속 스크롤
const SECTION_PRESCROLL: Record<string, number> = {
  // 카드 탭 (최상단 바로 아래부터 시작)
  '이용금액 결제': 1,
  '카드 신청':     2,
  '카드분실':      2,
  '내 카드 정보':  3,

  // 금융 탭 (카드 탭 전체 통과 후: ~5회)
  '금융 LOCA MONEY':    5,
  '자동차 금융':        6,
  '비회원 신용대출':    7,
  '일반대출':           7,

  // 혜택 탭 (카드+금융 통과 후: ~8회)
  '로카 투어':          8,
  '로카 혜택':          9,
  '정부지원 혜택':      10,
  '디지로카 트래블':    11,

  // 사회공헌 탭 (카드+금융+혜택 통과 후: ~12회)
  '사회공헌':           12,

  // 내 가게 탭 (전체 통과 후: ~13회)
  '내 가게(Selly)':     13,
};


// ─────────────────────────────────────────────
// 스크롤 헬퍼
// ─────────────────────────────────────────────

async function swipeUp(driver: any) {
  await driver.execute('mobile: scrollGesture', {
    left: 0, top: 400, width: 1080, height: 1600,
    direction: 'up', percent: 1.0,
  });
}

async function swipeDown(driver: any) {
  await driver.execute('mobile: scrollGesture', {
    left: 0, top: 500, width: 1080, height: 1600,
    direction: 'down', percent: 0.35,
  });
}

async function swipeDownLarge(driver: any) {
  await driver.execute('mobile: scrollGesture', {
    left: 0, top: 300, width: 1080, height: 1600,
    direction: 'down', percent: 0.65,
  });
}

export async function scrollToMenuTop(driver: any) {
  for (let i = 0; i < 5; i++) await swipeUp(driver);
  await driver.pause(500);
}

// ─────────────────────────────────────────────
// bounds 기반 뷰포트 확인
// ─────────────────────────────────────────────

async function elementInViewport(driver: any, sel: string): Promise<boolean> {
  try {
    const el = await driver.$(sel);
    const bounds: string = await el.getAttribute('bounds');
    if (!bounds) return false;
    const m = bounds.match(/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);
    if (!m) return false;
    const top    = parseInt(m[2]);
    const bottom = parseInt(m[4]);
    return top >= 150 && bottom <= 2100 && bottom - top > 20;
  } catch {
    return false;
  }
}

// ─────────────────────────────────────────────
// 섹션 헤더로 이동 (큰 스와이프로 점프)
// ─────────────────────────────────────────────

async function jumpToSection(driver: any, section: string): Promise<void> {
  const preScrolls = SECTION_PRESCROLL[section] ?? 0;
  if (preScrolls === 0) return;

  console.log(`  [섹션] "${section}" 로 이동 (큰 스크롤 ${preScrolls}회)`);
  for (let i = 0; i < preScrolls; i++) {
    await swipeDownLarge(driver);
    await driver.pause(100);
  }

  const sels = [
    `android=new UiSelector().text("${section}")`,
    `android=new UiSelector().description("${section}")`,
    `android=new UiSelector().descriptionContains("${section}")`,
  ];
  for (const sel of sels) {
    if (await elementInViewport(driver, sel)) {
      console.log(`  [섹션] ✓ "${section}" 헤더 확인`);
      return;
    }
  }
  console.log(`  [섹션] 헤더 미확인, 현재 위치에서 탐색 시작`);
}

// ─────────────────────────────────────────────
// 항목 찾기
// 최상단 이동 → 섹션 점프 → 소단위 탐색
// ─────────────────────────────────────────────

async function findNative(driver: any, item: string, maxScroll = 20): Promise<any | null> {
  const desc        = itemDesc(item);
  const anchor      = SECTION_ANCHOR[item];
  const exactSel    = `android=new UiSelector().description("${desc}")`;
  const containsSel = `android=new UiSelector().descriptionContains("${desc}")`;
  const textSel     = `android=new UiSelector().text("${desc}")`;
  const textContSel = `android=new UiSelector().textContains("${desc}")`;

  await scrollToMenuTop(driver);

  if (anchor) {
    await jumpToSection(driver, anchor);
  }

  console.log(`  [native] 찾는 중: "${desc}"${anchor ? ` (${anchor})` : ''} (최대 ${maxScroll}회)`);
  for (let i = 0; i < maxScroll; i++) {
    if (await elementInViewport(driver, exactSel)) {
      console.log(`  [native] ✓ 발견 desc exact (${i}회 스크롤)`);
      return driver.$(exactSel);
    }
    if (await elementInViewport(driver, containsSel)) {
      console.log(`  [native] ✓ 발견 desc contains (${i}회 스크롤)`);
      return driver.$(containsSel);
    }
    if (await elementInViewport(driver, textSel)) {
      console.log(`  [native] ✓ 발견 text exact (${i}회 스크롤)`);
      return driver.$(textSel);
    }
    if (await elementInViewport(driver, textContSel)) {
      console.log(`  [native] ✓ 발견 text contains (${i}회 스크롤)`);
      return driver.$(textContSel);
    }
    await swipeDown(driver);
    await driver.pause(200);
  }
  return null;
}

// ─────────────────────────────────────────────
// 스크린샷 (진입 후 4초 대기)
// ─────────────────────────────────────────────

function kstTimestamp() {
  const d = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-');
}

export async function captureScreen(driver: any, label: string) {
  await driver.pause(3000);
  const ts = kstTimestamp();
  const safeLabel = label.replace(/[\s/·()·\[\]]/g, '_');
  const logs = flushLogs();
  const screenshot = await driver.takeScreenshot();
  const base = `menu_${safeLabel}_${ts}`;
  writeFileSync(join(SCREENSHOTS_DIR, `${base}.png`), screenshot, 'base64');
  writeFileSync(join(SCREENSHOTS_DIR, `${base}.log`), logs);
  console.log(`  📸 ${base}.png`);
}

// ─────────────────────────────────────────────
// 전체 플로우: 탭 전환 → 항목 탐색 → 진입 → 스샷 → 복귀
// ─────────────────────────────────────────────

// 단독 파일용: 전체메뉴 → 항목 클릭 → 3초 대기 → 함수 종료 (항목 화면 유지)
// 스크린샷은 afterEach의 captureSuccess 한 번만 촬영 → reporter/Menu_XX/screenshots/
// 앱 종료는 after hook의 deleteSession 이 담당
export async function tapMenuItemOnce(driver: any, _tab: string, item: string): Promise<void> {
  const el = await findNative(driver, item);
  if (!el) throw new Error(`"${item}" 를 찾을 수 없음`);
  await el.click();
  await driver.pause(3000);
}

export async function navigateAndCapture(
  driver: any,
  tab: string,
  item: string,
  maxScroll = 15,
  afterCapture?: (driver: any) => Promise<void>,
) {
  const el = await findNative(driver, item, maxScroll);
  if (!el) throw new Error(`"${item}" 를 찾을 수 없음`);

  await el.click();
  await captureScreen(driver, `${tab}_${item}`);
  await driver.pause(2000);

  if (afterCapture) {
    await afterCapture(driver);
  } else {
    await driver.back();
    await driver.pause(2000);
    await driver.back();
    await driver.pause(1000);
    await enterFullMenu(driver);
    await driver.pause(2000);
  }
}
