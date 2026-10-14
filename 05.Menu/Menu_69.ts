import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 혜택 > 정부지원 혜택', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_69');

  retryTest('Menu_69. 소상공인 경영안정 바우처 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '혜택', '소상공인 경영안정 바우처');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
