import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 혜택 > 정부지원 혜택', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_65');

  retryTest('Menu_65. 고유가 피해지원금 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '혜택', '고유가 피해지원금');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
