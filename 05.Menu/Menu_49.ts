import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 금융 > 일반대출', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_49');

  retryTest('Menu_49. 임대주택전세대출 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '금융', '임대주택전세대출');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
