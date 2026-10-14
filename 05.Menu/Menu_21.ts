import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 카드 > 카드 신청', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_21');

  retryTest('Menu_21. 티니카드(용돈카드) 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '카드', '티니카드(용돈카드)');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
