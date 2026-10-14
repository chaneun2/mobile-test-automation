import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 금융 > 자동차 금융', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_46');

  retryTest('Menu_46. 중고차일시불 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '금융', '중고차일시불');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
