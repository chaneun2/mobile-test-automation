import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 혜택 > 이벤트', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_60');

  retryTest('Menu_60. 친구에게 카드추천(이벤트) 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '혜택', '친구에게 카드추천(이벤트)');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
