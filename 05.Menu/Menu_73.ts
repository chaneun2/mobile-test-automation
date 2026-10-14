import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 사회공헌 > 사회공헌', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_73');

  retryTest('Menu_73. 포인트 기부 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '사회공헌', '포인트 기부');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
