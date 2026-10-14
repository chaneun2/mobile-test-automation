import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 내 가게 > 내 가게(Selly)', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_75');

  retryTest('Menu_75. 내 가게 Selly 홈 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '내 가게', '내 가게 Selly 홈');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
