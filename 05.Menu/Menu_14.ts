import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 카드 > 이용금액 결제', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_14');

  retryTest('Menu_14. 일부결제금액이월약정(리볼빙) 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '카드', '일부결제금액이월약정(리볼빙)');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
