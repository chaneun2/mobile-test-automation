import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 카드 > 카드매니저', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Menu_01', { noReset: true });

  test('Menu_01. 앱 재시작 후 전체메뉴 > 카드매니저 진입 확인', async (t) => {
    let cardImageShown = false;
    try {
      // 앱 재시작 (자동로그인 ON → 홈 화면 바로 진입)
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');

      // 홈 화면 로딩 대기
      const homeFooter = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/main_footer")');
      await homeFooter.waitForDisplayed({ timeout: 20000 });
      await ctx.driver.pause(1000);

      // 전체메뉴 진입
      await enterFullMenu(ctx.driver);

      // 카드매니저 클릭 → 진입
      await tapMenuItemOnce(ctx.driver, '카드', '카드매니저');

      // 카드매니저 화면 진입 확인
      const cardImage = ctx.driver.$('//android.widget.Image[@content-desc="롯데멤버스 카드 이미지"]');
      await cardImage.waitForDisplayed({ timeout: 10000 });
      cardImageShown = await cardImage.isDisplayed();
      await captureSuccess(t.name);
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
    assert.ok(cardImageShown, '카드매니저 진입 후 롯데멤버스 카드 이미지가 노출되지 않음');
  });
});
