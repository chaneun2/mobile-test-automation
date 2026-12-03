import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { flushLogs } from '../base.js';
import { setNavActive } from '../00.Common/common.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCREENSHOTS_DIR = join(__dirname, '..', 'reporter', 'menu', 'screenshots');
mkdirSync(SCREENSHOTS_DIR, { recursive: true });

// ─────────────────────────────────────────────
// 전체메뉴 진입
// ─────────────────────────────────────────────

export async function enterFullMenu(driver: any) {
  console.log('[전체메뉴] 진입 중...');
  const menuBtn = await driver.$(
    '//androidx.compose.ui.platform.ComposeView[@resource-id="com.lcacApp:id/cv_main_header"]/android.view.View/android.view.View/android.view.View[4]'
  );
  await menuBtn.waitForDisplayed({ timeout: 12000 }); // 앱 로딩 지연 대응
  // 최대 3번 재시도 — 클릭이 씹혀 메뉴가 안 열리는 경우 대응
  let menuOpened = false;
  for (let i = 0; i < 3; i++) {
    setNavActive(true);
    try {
      await menuBtn.click();
    } finally {
      setNavActive(false);
    }
    await driver.pause(1500);
    menuOpened = await driver.$('android=new UiSelector().text("카드")')
      .waitForDisplayed({ timeout: 4000 }).then(() => true).catch(() => false);
    if (menuOpened) break;
    console.log(`[전체메뉴] 메뉴 미열림 → 재시도 (${i + 1}/3)`);
    await driver.pause(1000);
  }
  const tabEl = driver.$('android=new UiSelector().text("카드")');
  await tabEl.waitForDisplayed({ timeout: 5000 });
  // 탭 헤더가 아닌 실제 메뉴 항목이 accessibility tree에 등록될 때까지 대기
  const firstItem = driver.$('android=new UiSelector().descriptionContains("내 카드 실적·혜택")');
  await firstItem.waitForExist({ timeout: 10000 });
  console.log('[전체메뉴] ✓ 진입 완료');
}

// ─────────────────────────────────────────────
// content-desc 매핑
// ─────────────────────────────────────────────

const DESC_MAP: Record<string, string> = {
  '내 카드 실적·혜택':        '내 카드 실적·혜택',
  '정기결제':                '정기결제, 생활요금·유료서비스(케어)·구독',
  '플랜할인':                '플랜할인, LOCA·계열사·제휴사',
  'Weekly 자동결제':         'Weekly 자동결제, 매주 화요일',
  '분할납부':                '분할납부, 국내·해외 결제',
  '일부결제금액이월약정(리볼빙)': '일부결제금액이월약정(리볼빙), 신청·해지',
  '이용한도':                '이용한도, 상향·하향',
  '상품권·기프트카드':       '상품권·기프트카드, 사용등록·내역조회',
  '보유카드조회':            '보유카드조회, 일시정지·비밀번호 등록 및 변경',
  '결제계좌 변경':           '결제계좌 조회·변경, 계좌변경',
  '알림 서비스':             '알림 서비스, 카드사용알림·크레딧케어/플러스',
  '로카숲투어':              '로카숲투어, 숲길 따라 미션 즐기고 머니 받기',
  '캘린더':                  '캘린더, 내 일정·금융 일정',
  '포인트 조회':             '포인트 조회 , 조회·사용·전환',
  '로카파트너스':            '로카파트너스, 내 카드값 해결 방법',
  // '항공':                    '항공, 최저가 보상제·가격 알림 서비스',  // 메뉴 미노출
  // '호텔':                    '호텔, 최저가 보상제',                   // 메뉴 미노출
  '띵크어스':                '띵크어스, 세상을 바꾸는 가치있는 생각',
  '내 가게 Selly 홈':        '내 가게 Selly 홈, 개인사업자플랫폼',
};

function itemDesc(item: string): string {
  return DESC_MAP[item] ?? item;
}

// ─────────────────────────────────────────────
// 스크롤 헬퍼
// ─────────────────────────────────────────────

async function swipeUp(driver: any) {
  await driver.execute('mobile: scrollGesture', {
    left: 0, top: 400, width: 1080, height: 1600,
    direction: 'up', percent: 1.0,
  });
}

export async function scrollToMenuTop(driver: any) {
  for (let i = 0; i < 5; i++) await swipeUp(driver);
  await driver.pause(300);
}

// ─────────────────────────────────────────────
// 항목 찾기
// ─────────────────────────────────────────────

async function findNative(driver: any, item: string, maxScroll = 25): Promise<any | null> {
  const desc = itemDesc(item);
  console.log(`  [native] 찾는 중: "${desc}"`);

  const scrollable = `new UiScrollable(new UiSelector().scrollable(true).instance(0)).setMaxSearchSwipes(${maxScroll}).setSwipeDeadZonePercentage(0.35)`;
  const uiCandidates = [
    `android=${scrollable}.scrollIntoView(new UiSelector().description("${desc}"))`,
    `android=${scrollable}.scrollIntoView(new UiSelector().descriptionContains("${desc}"))`,
    `android=${scrollable}.scrollIntoView(new UiSelector().text("${desc}"))`,
    `android=${scrollable}.scrollIntoView(new UiSelector().textContains("${desc}"))`,
  ];
  const directSels = [
    `android=new UiSelector().description("${desc}")`,
    `android=new UiSelector().descriptionContains("${desc}")`,
    `android=new UiSelector().text("${desc}")`,
    `android=new UiSelector().textContains("${desc}")`,
  ];

  async function checkDirect(): Promise<any | null> {
    for (const dSel of directSels) {
      try {
        const el = driver.$(dSel);
        if (await el.isExisting()) return el;
      } catch {}
    }
    return null;
  }

  // ① 맨 위로 → 아래로 스크롤하며 탐색 (UiScrollable)
  await scrollToMenuTop(driver);
  for (const sel of uiCandidates) {
    try {
      if (await driver.$(sel).isExisting()) {
        const el = await checkDirect();
        if (el) { console.log(`  [native] ✓ 발견 (아래 방향): "${desc}"`); return el; }
        console.log(`  [native] UiScrollable isExisting=true 이나 직접 셀렉터 실패 → 다음 시도`);
      }
    } catch {}
  }

  // ② 못 찾으면 맨 위로 돌아가 다시 확인 (스크롤 과정에서 놓친 경우)
  console.log(`  [native] 아래 스크롤에서 미발견 → 맨 위로 돌아가 재확인`);
  await scrollToMenuTop(driver);
  await driver.pause(500);
  const el = await checkDirect();
  if (el) { console.log(`  [native] ✓ 발견 (최상단): "${desc}"`); return el; }

  // ③ 여기까지 오면 실패 → null → throw → retryTest가 앱 재시작 후 재시도
  console.log(`  [native] 찾지 못함 → FAIL`);
  return null;
}

// ─────────────────────────────────────────────
// 메뉴 진입 후 로딩 완료 대기
// ─────────────────────────────────────────────

async function waitForLoad(driver: any) {
  await driver.pause(1000); // 화면 전환 시작 대기
  // ProgressBar가 사라질 때까지 폴링 (최대 10초)
  for (let i = 0; i < 20; i++) {
    try {
      const pb = driver.$('android=new UiSelector().className("android.widget.ProgressBar")');
      if (!(await pb.isExisting())) break;
    } catch {
      break;
    }
    await driver.pause(500);
  }
  await driver.pause(1000); // 화면 안정화 대기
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
  setNavActive(true);
  try {
    await el.click();
  } finally {
    setNavActive(false);
  }
  await waitForLoad(driver);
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

  setNavActive(true);
  try {
    await el.click();
  } finally {
    setNavActive(false);
  }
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
