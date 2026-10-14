import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 카드 > 이용내역', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_03');

  retryTest('Menu_03. 결제예정금액 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '카드', '결제예정금액');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
