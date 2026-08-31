import { execSync } from 'child_process';
import { chromium } from 'playwright';
import { getDeviceId } from '../base.js';

function adb(deviceId: string, cmd: string) {
  execSync(`adb -s ${deviceId} ${cmd}`, { stdio: 'pipe' });
}

async function runBrowser() {
  const deviceId = await getDeviceId();
  adb(deviceId, 'shell am force-stop com.android.chrome');
  await new Promise(r => setTimeout(r, 1000));
  adb(deviceId, 'shell am start -a android.intent.action.VIEW -d "about:blank" com.android.chrome');
  await new Promise(r => setTimeout(r, 3000));
  adb(deviceId, 'forward tcp:9222 localabstract:chrome_devtools_remote');
  await new Promise(r => setTimeout(r, 1000));

  const browser = await chromium.connectOverCDP('http://localhost:9222');
  const context = browser.contexts()[0];
  const pages = context.pages();
  if (!pages.length) throw new Error('Chrome에 열린 탭이 없습니다.');
  return { page: pages[0], browser };
}

export async function runNaverShopping() {
  const { page, browser } = await runBrowser();

  await page.goto(
    'https://m.brand.naver.com/yonseidairy/products/8784873088'
    + '?nl-ts-pid=jB4y%2Fsqp6qKssCGIkjw-283973'
    + '&NaPm=ct%3Dmqhn59tf%7Cci%3DrBiRcgAAAZ7UFytfADYQnw%2E%2E01'
    + '%7Ctr%3Dpmax%7Chk%3Def3c94d05c9596f684fc8981b687310f67c5f04b'
    + '%7Cnacn%3D4zZqBIREDTNn'
  );
  await page.waitForLoadState('domcontentloaded');

  // 구매하기 버튼이 화면에 완전히 뜰 때까지 대기
  const buyOpenLocator = page.locator('[data-shp-area-id="buy_open"], button:has-text("바로구매"), a:has-text("바로구매"), button:has-text("구매하기"), a:has-text("구매하기")').first();
  await buyOpenLocator.waitFor({ state: 'visible', timeout: 30000 });

  await page.screenshot({ path: 'debug.png', fullPage: true });

  await buyOpenLocator.click();
  await new Promise(r => setTimeout(r, 1500));

  await page.screenshot({ path: 'debug2.png', fullPage: true });

  /*const buyLocator = page.locator('[data-shp-area-id="buy"]:visible, button:has-text("구매하기"):visible').first();
  await buyLocator.waitFor({ state: 'visible', timeout: 10000 });
  await buyLocator.click();
  */
  await page.waitForURL(/orders\.pay\.naver\.com/, { timeout: 15000 });
  await new Promise(r => setTimeout(r, 1500));

  await page.click('text=다른 결제수단 보기');
  await new Promise(r => setTimeout(r, 1000));

  await page.click('text=일반결제');
  await new Promise(r => setTimeout(r, 1000));

  await page.click('text=카드를 선택해주세요');
  await new Promise(r => setTimeout(r, 1000));

  await page.click('text=롯데');
  await new Promise(r => setTimeout(r, 1000));

  await page.waitForSelector('label[for="locapay"]', { timeout: 10000 });
  await page.click('label[for="locapay"]');
  await new Promise(r => setTimeout(r, 500));

  await page.waitForSelector('button[class*="largefull"]', { timeout: 10000 });
  await page.click('button[class*="largefull"]');

  await page.waitForSelector('iframe[id^="certificationFrame"]', { timeout: 15000 });
  const locaFrame = page.frameLocator('iframe[id^="certificationFrame"]');
  await locaFrame.getByRole('button', { name: '결제하기', exact: true }).click();
  await new Promise(r => setTimeout(r, 3000));

  console.log('완료');
  await browser.close();
}
