import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { flushLogs } from '../base.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCREENSHOTS_DIR = join(__dirname, '..', 'reporter', 'my', 'screenshots');
mkdirSync(SCREENSHOTS_DIR, { recursive: true });

function kstTimestamp() {
  const d = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-');
}

export async function captureScreen(driver: any, label: string) {
  await driver.pause(3000);
  const ts = kstTimestamp();
  const safeLabel = label.replace(/[\s/·()\[\]:]/g, '_');
  const logs = flushLogs();
  const screenshot = await driver.takeScreenshot();
  const base = `my_${safeLabel}_${ts}`;
  writeFileSync(join(SCREENSHOTS_DIR, `${base}.png`), screenshot, 'base64');
  writeFileSync(join(SCREENSHOTS_DIR, `${base}.log`), logs);
  console.log(`  📸 ${base}.png`);
}

// ─────────────────────────────────────────────
// MY 탭 진입
// ─────────────────────────────────────────────

export async function goToMyPage(driver: any) {
  console.log('[MY] MY 탭 진입 중...');
  const selectors = [
    'android=new UiSelector().description("MY")',
    'android=new UiSelector().descriptionContains("MY")',
    'android=new UiSelector().text("MY")',
    '//android.widget.TextView[@text="MY"]',
  ];
  for (const sel of selectors) {
    try {
      const el = await driver.$(sel);
      await el.waitForDisplayed({ timeout: 5000 });
      await el.click();
      await driver.pause(3000);
      console.log('[MY] ✓ MY 탭 진입 완료');
      return;
    } catch {}
  }
  throw new Error('MY 탭을 찾을 수 없음');
}

// ─────────────────────────────────────────────
// MY 페이지 최상단 복귀
// ─────────────────────────────────────────────

export async function scrollMyPageToTop(driver: any) {
  for (let i = 0; i < 5; i++) {
    await driver.execute('mobile: scrollGesture', {
      left: 0, top: 400, width: 1080, height: 1600,
      direction: 'up', percent: 1.0,
    });
    await driver.pause(200);
  }
  await driver.pause(500);
}

// ─────────────────────────────────────────────
// 뷰포트 내 요소 확인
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
    return top >= 100 && bottom <= 2200 && bottom - top > 10;
  } catch {
    return false;
  }
}

// ─────────────────────────────────────────────
// MY 메뉴 항목 탭 후 스크린샷 → 뒤로
// ─────────────────────────────────────────────

export async function tapAndCapture(
  driver: any,
  item: string,
  maxScroll = 6,
  afterCapture?: (driver: any) => Promise<void>,
) {
  console.log(`[MY] "${item}" 탭 중...`);
  const selectors = [
    `android=new UiSelector().text("${item}")`,
    `android=new UiSelector().description("${item}")`,
    `android=new UiSelector().descriptionContains("${item}")`,
    `//android.widget.TextView[@text="${item}"]`,
  ];

  for (let scroll = 0; scroll <= maxScroll; scroll++) {
    for (const sel of selectors) {
      if (await elementInViewport(driver, sel)) {
        const el = await driver.$(sel);
        await el.click();
        await captureScreen(driver, item);
        if (afterCapture) {
          await afterCapture(driver);
        } else {
          await driver.back();
          await driver.pause(2000);
        }
        console.log(`[MY] ✓ "${item}" 완료`);
        return;
      }
    }
    if (scroll < maxScroll) {
      await driver.execute('mobile: scrollGesture', {
        left: 0, top: 400, width: 1080, height: 1600,
        direction: 'down', percent: 0.4,
      });
      await driver.pause(300);
    }
  }
  throw new Error(`MY 메뉴 "${item}" 항목을 찾을 수 없음`);
}
