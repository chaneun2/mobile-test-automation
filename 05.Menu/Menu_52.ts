import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 혜택 > 로카 혜택', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_52');

  retryTest('Menu_52. 혜택리포트 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '혜택', '혜택리포트');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
