import { test, describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 금융 > LOCA MONEY', () => {
  const { ctx, captureFailure } = useDriver('Menu_40');

  test('Menu_40. 리스케줄(기간변경) 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '금융', '리스케줄(기간변경)');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
