import { describe } from 'node:test';
import { useDriver } from '../base.js';
// import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 카드 > 이용내역', () => {
  useDriver('Menu_08');

  // 플랜할인 미노출 처리로 인해 비활성화
  // retryTest('Menu_08. 플랜할인 진입 확인', async (t) => {
  //   try {
  //     await enterFullMenu(ctx.driver);
  //     await ctx.driver.pause(3000);
  //     await tapMenuItemOnce(ctx.driver, '카드', '플랜할인');
  //   } catch (e) {
  //     await captureFailure(t.name);
  //     throw e;
  //   }
  // });
});
