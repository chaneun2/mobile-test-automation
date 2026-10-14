import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 카드 > 내 카드 정보', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_34');

  retryTest('Menu_34. 해외 이용 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '카드', '해외 이용');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
