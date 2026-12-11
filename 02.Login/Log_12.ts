import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';

const { name: userName, birth: userBirth, jumin, mobile } = await getUserInfo();

describe('인증 > 아이디 비밀번호 설정 > 본인인증 > SMS 인증번호 수신 확인', () => {
  // Log_11 종료 상태(본인인증 화면 노출)에서 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_12', { noReset: true });

  test('Log_12-1. 인증 > 아이디 비밀번호 설정 > 본인인증 > SMS 인증번호 수신 확인', async (t) => {
    let otpFieldShown = false;
    try {
      // 선행 조건: Log_11 종료 후 본인인증 화면 노출 상태

      // 1. 이름 입력
      const nameInput = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/lcet_mobile_phone_auth_name")');
      await nameInput.waitForDisplayed({ timeout: 10000 });
      await nameInput.click();
      await nameInput.setValue(userName);
      await ctx.driver.pause(300);

      // 2. 주민번호 앞자리 입력
      const juminFront = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/et_mobile_phone_auth_front_resident_registration_number")');
      await juminFront.waitForDisplayed({ timeout: 5000 });
      await juminFront.click();
      await juminFront.setValue(userBirth);
      await ctx.driver.pause(300);

      // 3. 주민번호 뒷자리 입력 → 통신사 바텀시트 자동 노출
      const juminBack = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/et_mobile_phone_auth_back_resident_registration_number")');
      await juminBack.waitForDisplayed({ timeout: 5000 });
      await juminBack.click();
      await juminBack.setValue(jumin);
      await ctx.driver.pause(500);

      // 통신사 선택 (주민번호 뒷자리 입력 후 바텀시트 자동 노출)
      const carrierOption = ctx.driver.$(`android=new UiSelector().text("${mobile}")`);
      await carrierOption.waitForDisplayed({ timeout: 10000 });
      await carrierOption.click();
      await ctx.driver.pause(500);

      // 5. 인증요청 버튼 클릭
      const authBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_mobile_phone_auth_bottom_auth")');
      await authBtn.waitForDisplayed({ timeout: 10000 });
      await authBtn.click();
      await ctx.driver.pause(500);

      // 6. 전체 동의 후 인증 버튼 클릭
      const agreeBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth")');
      await agreeBtn.waitForDisplayed({ timeout: 10000 });
      await agreeBtn.click();
      await ctx.driver.pause(2000);

      // 기대결과: SMS 인증번호 수신 확인
      //   - OTP 입력 필드가 보이거나
      //   - 오토필로 즉시 입력되어 이미 비밀번호 화면으로 전환된 경우 모두 성공
      const otpInput = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/et_mobile_phone_auth_certification_number")');
      const pwScreen = ctx.driver.$('//android.widget.TextView[contains(@text,"비밀번호")]');

      otpFieldShown = await otpInput.waitForDisplayed({ timeout: 15000 }).then(() => true).catch(() =>
        pwScreen.waitForDisplayed({ timeout: 15000 }).then(() => true).catch(() => false)
      );
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(otpFieldShown, '전체 동의 후 인증 버튼 클릭 후 SMS 인증번호 입력 필드가 노출되지 않음');
  });
});
