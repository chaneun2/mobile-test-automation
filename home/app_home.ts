import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { flushLogs } from '../base.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCREENSHOTS_DIR = join(__dirname, '..', 'reporter', 'home', 'screenshots');
mkdirSync(SCREENSHOTS_DIR, { recursive: true });

function kstTimestamp() {
  const d = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-');
}

export async function captureScreen(driver: any, label: string) {
  await driver.pause(3000);
  const ts = kstTimestamp();
  const safeLabel = label.replace(/[\s/·()\[\]]/g, '_');
  const logs = flushLogs();
  const screenshot = await driver.takeScreenshot();
  const base = `home_${safeLabel}_${ts}`;
  writeFileSync(join(SCREENSHOTS_DIR, `${base}.png`), screenshot, 'base64');
  writeFileSync(join(SCREENSHOTS_DIR, `${base}.log`), logs);
  console.log(`  📸 ${base}.png`);
}

// ─────────────────────────────────────────────
// 홈 화면 진입
// ─────────────────────────────────────────────

export async function goHome(driver: any) {
  console.log('[홈] 홈 화면 진입 중...');
  await driver.activateApp('com.lcacApp');
  await driver.pause(3000);

  // 홈 탭 클릭 시도 (하단 네비게이션)
  const selectors = [
    'android=new UiSelector().description("홈")',
    'android=new UiSelector().descriptionContains("홈")',
    'android=new UiSelector().text("홈")',
  ];
  for (const sel of selectors) {
    try {
      const el = await driver.$(sel);
      await el.waitForDisplayed({ timeout: 3000 });
      await el.click();
      await driver.pause(2000);
      console.log('[홈] ✓ 홈 탭 클릭 완료');
      return;
    } catch {}
  }
  console.log('[홈] 홈 탭 description 없음 — 앱 활성화 상태로 진행');
}

// ─────────────────────────────────────────────
// 하단 탭 전환
// ─────────────────────────────────────────────

export async function switchBottomTab(driver: any, tabName: string) {
  console.log(`[홈] "${tabName}" 하단 탭 전환 중...`);
  const selectors = [
    `android=new UiSelector().description("${tabName}")`,
    `android=new UiSelector().descriptionContains("${tabName}")`,
    `android=new UiSelector().text("${tabName}")`,
    `//android.widget.TextView[@text="${tabName}"]`,
  ];
  for (const sel of selectors) {
    try {
      const el = await driver.$(sel);
      await el.waitForDisplayed({ timeout: 3000 });
      await el.click();
      await driver.pause(2000);
      console.log(`[홈] ✓ "${tabName}" 탭 전환 완료`);
      return;
    } catch {}
  }
  throw new Error(`하단 탭 "${tabName}" 을 찾을 수 없음`);
}

// ─────────────────────────────────────────────
// 헤더 버튼 (검색 / 알림)
// ─────────────────────────────────────────────

const HEADER_BASE =
  '//androidx.compose.ui.platform.ComposeView[@resource-id="com.lcacApp:id/cv_main_header"]/android.view.View/android.view.View';

export async function clickHeaderButton(driver: any, indexHint: number, descHints: string[]) {
  // description 우선 시도
  for (const desc of descHints) {
    try {
      const el = await driver.$(`android=new UiSelector().description("${desc}")`);
      await el.waitForDisplayed({ timeout: 2000 });
      await el.click();
      return;
    } catch {}
  }
  // XPath index fallback
  const el = await driver.$(`${HEADER_BASE}/android.view.View[${indexHint}]`);
  await el.waitForDisplayed({ timeout: 5000 });
  await el.click();
}

export async function clickSearch(driver: any) {
  console.log('[홈] 검색 버튼 클릭 중...');
  await clickHeaderButton(driver, 3, ['검색', '검색하기']);
  await driver.pause(2000);
  console.log('[홈] ✓ 검색 화면 진입 완료');
}

export async function clickNotification(driver: any) {
  console.log('[홈] 알림 버튼 클릭 중...');
  await clickHeaderButton(driver, 4, ['알림', '알림함', '공지']);
  await driver.pause(2000);
  console.log('[홈] ✓ 알림 화면 진입 완료');
}

// ─────────────────────────────────────────────
// 홈 화면 스크롤
// ─────────────────────────────────────────────

export async function scrollHome(driver: any, times = 3) {
  for (let i = 0; i < times; i++) {
    await driver.execute('mobile: scrollGesture', {
      left: 0, top: 400, width: 1080, height: 1600,
      direction: 'down', percent: 0.5,
    });
    await driver.pause(400);
  }
}

export async function scrollHomeToTop(driver: any) {
  for (let i = 0; i < 5; i++) {
    await driver.execute('mobile: scrollGesture', {
      left: 0, top: 400, width: 1080, height: 1600,
      direction: 'up', percent: 1.0,
    });
    await driver.pause(200);
  }
}

// ─────────────────────────────────────────────
// 홈 퀵메뉴 항목 탭 (이용내역, 결제 등)
// ─────────────────────────────────────────────

export async function tapQuickMenu(driver: any, itemName: string) {
  console.log(`[홈] 퀵메뉴 "${itemName}" 클릭 중...`);
  const selectors = [
    `android=new UiSelector().description("${itemName}")`,
    `android=new UiSelector().descriptionContains("${itemName}")`,
    `android=new UiSelector().text("${itemName}")`,
    `//android.widget.TextView[@text="${itemName}"]`,
  ];
  for (const sel of selectors) {
    try {
      const el = await driver.$(sel);
      await el.waitForDisplayed({ timeout: 3000 });
      await el.click();
      await driver.pause(2000);
      console.log(`[홈] ✓ 퀵메뉴 "${itemName}" 클릭 완료`);
      return;
    } catch {}
  }
  throw new Error(`퀵메뉴 "${itemName}" 항목을 찾을 수 없음`);
}
