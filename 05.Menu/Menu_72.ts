import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 혜택 > 디지로카 트래블', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_72');

  retryTest('Menu_72. 렌터카 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '혜택', '렌터카');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
