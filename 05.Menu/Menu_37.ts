import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 금융 > LOCA MONEY', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_37');

  retryTest('Menu_37. 단기카드대출 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '금융', '단기카드대출');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
