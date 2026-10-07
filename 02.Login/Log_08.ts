import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('시작하기 > 자동로그인 ON 상태 > 앱 재실행 > 홈 화면 랜딩 점검', () => {
  // Log_07 종료 상태(자동로그인 ON 변경 완료)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_08', { noReset: true });

  test('Log_08-1. 자동로그인 ON 상태에서 앱 재실행 시 홈 화면으로 바로 랜딩', async (t) => {
    let homePageShown = false;
    try {
      // 앱 재실행 — 자동로그인 ON 상태이므로 홈 화면으로 바로 진입되어야 함
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 홈 화면 노출 확인 (간편번호 로그인 화면 없이 바로 홈으로 이동)
      const homeViewPager = ctx.driver.$('id=com.lcacApp:id/vp_main');
      await homeViewPager.waitForDisplayed({ timeout: 10000 });
      homePageShown = await homeViewPager.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(homePageShown, '자동로그인 ON 상태에서 앱 재실행 시 홈 화면이 노출되지 않음');
  });
});
