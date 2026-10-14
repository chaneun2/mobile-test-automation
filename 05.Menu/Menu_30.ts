import { describe } from 'node:test';
import { useDriver } from '../base.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 카드 > 내 카드 정보', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_30');

  retryTest('Menu_30. 가상계좌 신청·조회 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '카드', '가상계좌 신청·조회');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
