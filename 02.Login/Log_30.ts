import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';

// 선행조건: 자동 로그인 ON 상태
const { } = await getUserInfo();

describe('Log_20. 로그인 > 로그인(자동)', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_30');

  test('Log_30-1. 자동 로그인 ON 상태에서 앱 실행 시 홈 페이지 자동 노출', async (t) => {
    let homePageShown = false;
    try {
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(3000);

      // 자동 로그인 → 홈 페이지 노출 확인 (로그인 페이지 없이 바로 홈으로)
      const homeViewPager = ctx.driver.$('id=com.lcacApp:id/vp_main');
      await homeViewPager.waitForDisplayed({ timeout: 15000 });
      homePageShown = await homeViewPager.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }

    assert.ok(homePageShown, '홈 화면이 노출되지 않음 (vp_main not displayed)');
  });
});
