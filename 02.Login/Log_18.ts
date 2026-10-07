import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('휴대폰 인증 화면 > 다음 버튼 클릭 > 동의 > 전화번호 오류 얼럿 팝업 노출 점검', () => {
  // Log_17 종료 상태(휴대폰 인증 화면)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_18', { noReset: true });

  test('Log_18-1. 하단 다음 버튼 클릭 > 휴대폰 인증 동의 > 전화번호 오류 얼럿 팝업 노출', async (t) => {
    let alertPopupShown = false;
    try {
      // 하단 다음 버튼 클릭
      const nextBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_appcard_entry_cert_bottom_auth")');
      await nextBtn.waitForDisplayed({ timeout: 10000 });
      await nextBtn.click();

      // 휴대폰 인증 동의 버튼 클릭
      const termsAuthBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth")');
      await termsAuthBtn.waitForDisplayed({ timeout: 10000 });
      await termsAuthBtn.click();

      // 전화번호 오류 얼럿 팝업 노출 확인
      const alertTitle = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tv_loca_title")');
      await alertTitle.waitForDisplayed({ timeout: 10000 });
      alertPopupShown = await alertTitle.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(alertPopupShown, '휴대폰 인증 동의 후 전화번호 오류 얼럿 팝업이 노출되지 않음');
  });
});
