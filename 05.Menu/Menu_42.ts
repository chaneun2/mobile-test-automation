import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 금융 > 자동차 금융', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_42');

  retryTest('Menu_42. 롯데렌터카 신차장기렌터카 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '금융', '롯데렌터카 신차장기렌터카');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
