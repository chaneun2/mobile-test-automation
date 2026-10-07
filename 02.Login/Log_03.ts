import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { doMoAuthSend } from '../00.Common/common.js';

describe('시작하기 > 인증요청 > 문자 전송 > 앱 복귀 점검', () => {
  // Log_02 종료 상태(인증요청 버튼 화면)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_03', { noReset: true });

  test('Log_03-1. 인증요청 > 휴대폰 인증 동의 > 확인 > 인증문자 전송 후 로카앱 복귀', async (t) => {
    let appPackage = '';
    try {
      // 인증요청 버튼 클릭
      const requestAuthBtn = ctx.driver.$('id=com.lcacApp:id/buttonRequestAuth');
      await requestAuthBtn.waitForDisplayed({ timeout: 10000 });
      await requestAuthBtn.click();

      // 휴대폰 인증 이용약관 동의 버튼 클릭
      const termsBtn = ctx.driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth');
      await termsBtn.waitForDisplayed({ timeout: 10000 });
      await termsBtn.click();

      // 휴대폰 인증 안내 바텀시트 확인 버튼 클릭
      const confirmBtn = ctx.driver.$('id=com.lcacApp:id/buttonBottomSheet');
      await confirmBtn.waitForDisplayed({ timeout: 10000 });
      await confirmBtn.click();

      // 문자메시지 앱으로 전환 후 MO 인증 문자 전송, 로카앱으로 복귀
      await doMoAuthSend(ctx.driver);

      appPackage = await ctx.driver.getCurrentPackage();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.strictEqual(appPackage, 'com.lcacApp', `인증 완료 후 로카앱으로 복귀되지 않음. actual: "${appPackage}"`);
  });
});
