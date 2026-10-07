import { test, describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 혜택 > 로카 혜택', () => {
  const { ctx, captureFailure } = useDriver('Menu_58');

  test('Menu_58. 내 주변 혜택 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '혜택', '내 주변 혜택');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
