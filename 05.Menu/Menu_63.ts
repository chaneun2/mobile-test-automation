import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 혜택 > 로카 혜택', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_63');

  retryTest('Menu_63. 롯데멤버스 카드 L.POINT 미리적립 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '혜택', '롯데멤버스 카드 L.POINT 미리적립');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
