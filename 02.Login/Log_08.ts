import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { doMoAuthSend, getLatestOtpFromNotification } from '../00.Common/common.js';

describe('인증 > 내 명의 휴대폰이 아니라면 > 휴대폰 인증 > 계좌인증 화면 노출', () => {
  // Log_07 종료 상태(휴대폰 인증 화면)에서 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_08', { noReset: true });

  test('Log_08-1. 인증 > 내 명의 휴대폰이 아니라면 > 휴대폰 인증 > 계좌인증 화면 노출', async (t) => {
    let accountAuthShown = false;
    try {
      // 선행 조건: Log_07 종료 후 휴대폰 인증 화면 노출 상태

      // ── OTP 입력 공통 로직 ───────────────────────────────────────────────
      const enterOtp = async (): Promise<void> => {
        const otp = await getLatestOtpFromNotification(ctx.driver, '앱카드 등록 인증번호', 4, 60000);
        if (!otp) throw new Error('알림에서 4자리 인증번호를 가져오지 못했습니다.');

        const otpInput = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/et_bottom_sheet_auth_number_input_auth_number")');
        await otpInput.waitForDisplayed({ timeout: 10000 });
        await otpInput.click();
        await ctx.driver.pause(800);

        const otpSuggestion = ctx.driver.$(`android=new UiSelector().text("${otp}")`);
        if (await otpSuggestion.isExisting().catch(() => false)) {
          await otpSuggestion.click();
        } else {
          await otpInput.setValue(otp);
        }
        await ctx.driver.pause(500);

        // 확인 버튼이 있으면 클릭 (자동 제출 없는 경우)
        const confirmBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/buttonBottomSheet")');
        const confirmShown = await confirmBtn.waitForDisplayed({ timeout: 5000 }).then(() => true).catch(() => false);
        if (confirmShown) {
          await confirmBtn.click();
          await ctx.driver.pause(1000);
        }
      };

      // 1. 다음 버튼 탭
      const nextBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_appcard_entry_cert_bottom_auth")');
      await nextBtn.waitForDisplayed({ timeout: 10000 });
      await nextBtn.click();
      await ctx.driver.pause(1000);

      // 2. 전체 동의 후 인증 버튼 탭
      const agreeBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth")');
      await agreeBtn.waitForDisplayed({ timeout: 10000 });
      await agreeBtn.click();
      await ctx.driver.pause(1000);

      // 3. OTP 추출 및 입력 (1차 시도)
      await enterOtp();

      // 4. 인증번호 불일치 팝업 감지 → 재시도 1회
      const errorPopup = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
      const otpMismatch = await errorPopup.waitForDisplayed({ timeout: 4000 }).then(() => true).catch(() => false);

      if (otpMismatch) {
        // 확인 버튼 클릭
        await errorPopup.click();
        await ctx.driver.pause(500);

        // 다시 다음 버튼 탭
        const retryNextBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_appcard_entry_cert_bottom_auth")');
        await retryNextBtn.waitForDisplayed({ timeout: 10000 });
        await retryNextBtn.click();
        await ctx.driver.pause(1000);

        // 전체 동의 후 인증 버튼 탭
        const retryAgreeBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth")');
        await retryAgreeBtn.waitForDisplayed({ timeout: 10000 });
        await retryAgreeBtn.click();
        await ctx.driver.pause(3000);

        // 새 OTP 추출 및 입력 (2차 시도)
        await enterOtp();
        await ctx.driver.pause(7000);
      }

      // 5. SMS 인증 전송 버튼 클릭 후 로카앱 복귀
      await doMoAuthSend(ctx.driver);
      await ctx.driver.pause(3000);

      // 기대결과: 계좌인증 화면 노출되어야 함 (다음 버튼 resource ID로 확인)
      const accountAuthNextBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_appcard_account_cert_bottom_auth")');
      await accountAuthNextBtn.waitForDisplayed({ timeout: 20000 });
      accountAuthShown = await accountAuthNextBtn.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(accountAuthShown, 'SMS 인증 완료 후 계좌인증 화면이 노출되지 않음');
  });
});
