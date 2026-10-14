import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 카드 > 카드분실', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_23');

  retryTest('Menu_23. 분실신고 해제 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '카드', '분실신고 해제');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
