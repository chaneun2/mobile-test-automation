import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 카드 > 이용내역', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_06');

  retryTest('Menu_06. 교통·하이패스 이용내역 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '카드', '교통·하이패스 이용내역');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
