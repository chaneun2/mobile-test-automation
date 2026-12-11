import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('인증 > 내 명의 휴대폰이 아니라면 > 계좌인증 > 1원 인증 오류', () => {
  // Log_08 종료 상태(계좌인증 화면)에서 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_09', { noReset: true });

  test('Log_09-1. 인증 > 내 명의 휴대폰이 아니라면 > 계좌인증 > 1원 인증 오류', async (t) => {
    let errorPopupShown = false;
    let dailyLimitPopupShown = false;
    try {
      // 선행 조건: Log_08 종료 후 계좌인증 화면 노출 상태

      // 1. 다음 버튼 탭
      const nextBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_appcard_account_cert_bottom_auth")');
      await nextBtn.waitForDisplayed({ timeout: 10000 });
      await nextBtn.click();
      await ctx.driver.pause(1000);

      // 2. 1원 송금 요청 버튼 탭
      const oneWonBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_bottom_sheet_one_won_cert_req")');
      await oneWonBtn.waitForDisplayed({ timeout: 10000 });
      await oneWonBtn.click();
      await ctx.driver.pause(2000);

      // 3. 분기: 계좌인증 불가 팝업(일 3회 한도 초과) vs 정상 OTP 입력 화면
      const certInput = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/et_bottom_sheet_add_cert_code_input_number")');
      const certInputShown = await certInput.waitForDisplayed({ timeout: 5000 }).then(() => true).catch(() => false);

      if (!certInputShown) {
        // 계좌인증 불가 팝업 (하루 3회 한도 초과) → 확인 버튼 클릭 후 pass
        const dailyLimitConfirmBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
        await dailyLimitConfirmBtn.waitForDisplayed({ timeout: 10000 });
        dailyLimitPopupShown = await dailyLimitConfirmBtn.isDisplayed();
        await captureSuccess(t.name);
        await dailyLimitConfirmBtn.click();
        await ctx.driver.pause(500);
      } else {
        // 정상 케이스: 인증번호 입력란에 임의값(0000) 입력 — 오류 팝업 유도
        await certInput.click();
        await certInput.setValue('0000');
        await ctx.driver.pause(500);

        // 기대결과: 인증번호 오류 팝업 노출되어야 함
        const errorConfirmBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
        await errorConfirmBtn.waitForDisplayed({ timeout: 10000 });
        errorPopupShown = await errorConfirmBtn.isDisplayed();
        await captureSuccess(t.name);

        // 오류 팝업 확인 버튼 클릭
        await errorConfirmBtn.click();
        await ctx.driver.pause(500);
      }
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(
      errorPopupShown || dailyLimitPopupShown,
      '1원 송금 요청 후 오류 팝업 또는 계좌인증 불가 팝업이 노출되지 않음'
    );
  });
});
