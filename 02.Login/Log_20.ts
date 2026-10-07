import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('앱 재시작 > 간편번호 로그인 화면 > 잘못된 번호 입력 > 오류 얼럿 노출 점검', () => {
  // Log_19 종료 상태(자동로그인 OFF, 홈 화면)에서 앱 재시작 후 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_20', { noReset: true });

  test('Log_20-1. 앱 재시작 > 간편번호 잘못 입력(111111) > 오류 얼럿 확인 버튼 노출', async (t) => {
    let confirmBtnShown = false;
    try {
      // 앱 재시작 (자동로그인 OFF → 간편번호 로그인 화면)
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 간편번호 로그인 화면 확인
      const pinLoginTitle = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호")]');
      await pinLoginTitle.waitForDisplayed({ timeout: 10000 });

      // 잘못된 간편번호 입력: 111111
      for (const digit of '111111') {
        const key = ctx.driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
        await key.waitForDisplayed({ timeout: 5000 });
        await key.click();
      }
      await ctx.driver.pause(1000);

      // 오류 얼럿 확인 버튼 노출 확인
      const confirmBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
      await confirmBtn.waitForDisplayed({ timeout: 10000 });
      confirmBtnShown = await confirmBtn.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(confirmBtnShown, '잘못된 간편번호 입력 후 오류 얼럿 확인 버튼이 노출되지 않음');
  });
});
