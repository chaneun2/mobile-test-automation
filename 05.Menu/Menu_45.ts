import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 금융 > 자동차 금융', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_45');

  retryTest('Menu_45. 환승오토 할부유예 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '금융', '환승오토 할부유예');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
