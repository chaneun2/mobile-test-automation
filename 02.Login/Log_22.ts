import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('로그인 > 앱 재실행 후 홈 화면 출력 확인', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_22', { noReset: true });

  test('Log_22-1. 로그인 > 앱 재실행 후 홈 화면 출력 확인', async (t) => {
    let homeShown = false;
    try {
      // 1. 앱 재실행
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(3000);

      // 기대결과: 홈 화면 노출되어야 함
      const homeScreen = ctx.driver.$('id=com.lcacApp:id/vp_main');
      await homeScreen.waitForDisplayed({ timeout: 15000 });
      homeShown = await homeScreen.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(homeShown, '앱 재실행 후 홈 화면이 노출되지 않음');
  });
});
