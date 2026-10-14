import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 혜택 > 로카 혜택', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_62');

  retryTest('Menu_62. LGU+ 5G 무제한 요금제 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '혜택', 'LGU+ 5G 무제한 요금제');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
