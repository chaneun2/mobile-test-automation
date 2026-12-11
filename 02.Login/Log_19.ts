import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { enterSimplePin, getLatestOtpFromSms } from '../00.Common/common.js';

const { name: userName, birth: userBirth, jumin, mobile, pw: simplePin } = await getUserInfo();

describe('로그인 > 설정에서 자동로그인 OFF 후 간편번호 재설정 완료', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_19', { noReset: true });

  test('Log_19-1. 로그인 > 설정에서 자동로그인 OFF 후 간편번호 재설정 완료', async (t) => {
    let completeShown = false;
    try {
      // ── STEP 1. 앱 재실행 ────────────────────────────────────────────────
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(3000);

      // ── STEP 2. 메뉴 > 설정 > 자동 로그인 OFF ───────────────────────────
      const menuBtn = ctx.driver.$('android=new UiSelector().className("android.view.View").instance(19)');
      await menuBtn.waitForDisplayed({ timeout: 10000 });
      await menuBtn.click();
      await ctx.driver.pause(1500);

      const settingsMenu = ctx.driver.$('android=new UiSelector().text("설정")');
      await settingsMenu.waitForDisplayed({ timeout: 10000 });
      await settingsMenu.click();
      await ctx.driver.pause(1000);

      const autoLoginCb = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/cb_auto_login")');
      await autoLoginCb.waitForDisplayed({ timeout: 10000 });
      if ((await autoLoginCb.getAttribute('checked')) === 'true') {
        await autoLoginCb.click();
        await ctx.driver.pause(500);
        const confirmPopupBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
        await confirmPopupBtn.waitForDisplayed({ timeout: 10000 });
        await confirmPopupBtn.click();
        await ctx.driver.pause(500);
      }

      // ── STEP 3. 앱 재실행 ────────────────────────────────────────────────
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(3000);

      // ── STEP 4. 간편번호 설정 → 간편번호 재설정 버튼 클릭 ──────────────
      const pinSettingBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tv_login_number_simple_number_setting")');
      await pinSettingBtn.waitForDisplayed({ timeout: 10000 });
      await pinSettingBtn.click();
      await ctx.driver.pause(1000);

      const pinResetBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tv_simple_number_auth_resetting")');
      await pinResetBtn.waitForDisplayed({ timeout: 10000 });
      await pinResetBtn.click();
      await ctx.driver.pause(1000);

      // ── STEP 5. 본인인증 — 이름 / 주민번호 / 통신사 입력 ────────────────
      const nameInput = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/lcet_mobile_phone_auth_name")');
      await nameInput.waitForDisplayed({ timeout: 10000 });
      await nameInput.click();
      await nameInput.setValue(userName);
      await ctx.driver.pause(300);

      const juminFront = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/et_mobile_phone_auth_front_resident_registration_number")');
      await juminFront.waitForDisplayed({ timeout: 5000 });
      await juminFront.click();
      await juminFront.setValue(userBirth);
      await ctx.driver.pause(300);

      // 주민번호 뒷자리 첫 자리(성별) 입력 → 통신사 선택 팝업 자동 노출
      const juminBack = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/et_mobile_phone_auth_back_resident_registration_number")');
      await juminBack.waitForDisplayed({ timeout: 5000 });
      await juminBack.click();
      await juminBack.setValue(jumin);
      await ctx.driver.pause(500);

      const carrierOption = ctx.driver.$(`android=new UiSelector().text("${mobile}")`);
      await carrierOption.waitForDisplayed({ timeout: 10000 });
      await carrierOption.click();
      await ctx.driver.pause(500);

      // ── STEP 6. 인증요청 → 전체 동의 후 인증 ───────────────────────────
      const authBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_mobile_phone_auth_bottom_auth")');
      await authBtn.waitForDisplayed({ timeout: 10000 });
      await authBtn.click();
      await ctx.driver.pause(500);

      const agreeBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth")');
      await agreeBtn.waitForDisplayed({ timeout: 10000 });
      await agreeBtn.click();
      await ctx.driver.pause(2000);

      // ── STEP 7. 수신된 6자리 SMS 인증번호 추출 → 입력 ──────────────────
      const otp = await getLatestOtpFromSms(ctx.driver, 'LOCA', 6, 60000);
      if (!otp) throw new Error('SMS에서 6자리 인증번호를 가져오지 못했습니다.');

      const otpInput = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/et_bottom_sheet_auth_number_input_auth_number")');
      await otpInput.waitForDisplayed({ timeout: 10000 });
      await otpInput.click();
      await ctx.driver.pause(500);

      const otpSuggestion = ctx.driver.$(`android=new UiSelector().text("${otp}")`);
      if (await otpSuggestion.isExisting().catch(() => false)) {
        await otpSuggestion.click();
      } else {
        await otpInput.setValue(otp);
      }
      await ctx.driver.pause(500);

      const confirmOtpBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/buttonBottomSheet")');
      await confirmOtpBtn.waitForDisplayed({ timeout: 10000 });
      await confirmOtpBtn.click();
      await ctx.driver.pause(1000);

      // ── STEP 8. 간편번호 재설정 — pw1 2회 입력 ──────────────────────────
      const pinKey = ctx.driver.$('android=new UiSelector().description("1")');
      await pinKey.waitForDisplayed({ timeout: 15000 });
      await enterSimplePin(ctx.driver, simplePin);
      await ctx.driver.pause(1000);

      // 기대결과: 간편번호 재설정 완료 화면 노출되어야 함
      const completeMsg = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tv_default_setting_complete_msg")');
      await completeMsg.waitForDisplayed({ timeout: 15000 });
      completeShown = await completeMsg.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(completeShown, '간편번호 재설정 후 완료 화면이 노출되지 않음');
  });
});
