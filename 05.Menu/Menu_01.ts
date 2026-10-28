import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 카드 > 내 카드 실적·혜택', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_01', { noReset: true });

  retryTest('Menu_01. 앱 재시작 후 전체메뉴 > 내 카드 실적·혜택 진입 확인', async (t) => {
    try {
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');

      const homeFooter = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/main_footer")');
      await homeFooter.waitForDisplayed({ timeout: 20000 });
      await ctx.driver.pause(1000);

      await enterFullMenu(ctx.driver);
      await tapMenuItemOnce(ctx.driver, '카드', '내 카드 실적·혜택');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
