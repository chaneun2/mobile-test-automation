import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { enterSimplePin } from '../00.Common/common.js';

const { name: userName, birth: userBirth, sex, mobile, pw2: simplePin2 } = await getUserInfo();

describe('간편번호 재설정 > 본인인증 > 간편번호 재설정 완료 화면 노출 점검', () => {
  // Log_22 종료 상태(간편번호 설정 화면)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_23', { noReset: true });

  test('Log_23-1. 이름/주민번호/통신사 입력 > 인증 요청 > 동의 > 간편번호 재입력 > 설정 완료 화면 노출', async (t) => {
    let completeShown = false;
    try {
      // 이름 입력
      const nameInput = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/lcet_mobile_phone_auth_name")');
      await nameInput.waitForDisplayed({ timeout: 10000 });
      await nameInput.click();
      await nameInput.setValue(userName);

      // 주민번호 앞자리(생년월일) 입력
      const birthInput = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/et_mobile_phone_auth_front_resident_registration_number")');
      await birthInput.waitForDisplayed({ timeout: 5000 });
      await birthInput.click();
      await birthInput.setValue(userBirth);

      // 주민번호 뒷자리 성별 입력 (일반 키패드 — pressKeyCode 사용)
      const sexLayout = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/ll_mobile_phone_auth_back_resident_registration_number")');
      await sexLayout.waitForDisplayed({ timeout: 5000 });
      await sexLayout.click();
      await ctx.driver.pause(500);
      await ctx.driver.pressKeyCode(parseInt(sex) + 7); // '1'→8, '2'→9 (Android KeyEvent.KEYCODE_1=8)

      // 통신사 선택
      const carrierOption = ctx.driver.$(`android=new UiSelector().text("${mobile}")`);
      await carrierOption.waitForDisplayed({ timeout: 10000 });
      await carrierOption.click();

      // 인증 요청 버튼 클릭
      const authRequestBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_mobile_phone_auth_bottom_auth")');
      await authRequestBtn.waitForDisplayed({ timeout: 10000 });
      await authRequestBtn.click();

      // 전체 동의 후 인증 버튼 클릭
      const termsAuthBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth")');
      await termsAuthBtn.waitForDisplayed({ timeout: 10000 });
      await termsAuthBtn.click();

      // 간편번호 2회 입력 (재설정)
      await enterSimplePin(ctx.driver, simplePin2);

      // 간편번호 설정되었습니다. 화면 노출 확인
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
