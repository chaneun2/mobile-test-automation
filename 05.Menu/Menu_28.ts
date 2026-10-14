import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 카드 > 내 카드 정보', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_28');

  retryTest('Menu_28. 결제일 변경 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '카드', '결제일 변경');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
