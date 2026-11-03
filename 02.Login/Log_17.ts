import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMoAuthSend, enterCardPw, enterSimplePin } from '../00.Common/common.js';

const { name: userName, birth: userBirth, sex, mobile, cardpw, pw: simplePin } = await getUserInfo();

describe('앱 초기화 > 정상 등록 > 간편번호 입력 완료 > 생체인증 팝업 노출 점검', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_17', { noReset: true });

  test('Log_17-1. 앱 초기화 후 재실행 > 이름/주민번호/통신사 > MO 인증 > 카드PW > 간편번호 2회 > 생체인증 팝업 노출', async (t) => {
    let biometricShown = false;
    try {
      // 앱 완전 초기화
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.execute('mobile: clearApp', { appId: 'com.lcacApp' });
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 동의 팝업 처리
      const agreePopup = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/layoutContent")');
      if (await agreePopup.isExisting() && await agreePopup.isDisplayed()) {
        const agreeBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
        if (await agreeBtn.isExisting()) await agreeBtn.click();
        await ctx.driver.pause(500);
      }

      // 알림 허용 팝업
      const notiPopup = ctx.driver.$('android=new UiSelector().resourceId("com.android.permissioncontroller:id/content_container")');
      if (await notiPopup.isExisting() && await notiPopup.isDisplayed()) {
        const allowBtn = ctx.driver.$('android=new UiSelector().resourceId("com.android.permissioncontroller:id/permission_allow_button")');
        if (await allowBtn.isExisting()) await allowBtn.click();
        await ctx.driver.pause(500);
      }

      // 권한 허용 확인 버튼
      const permissionView = ctx.driver.$('android=new UiSelector().className("android.view.View").instance(1)');
      if (await permissionView.isExisting() && await permissionView.isDisplayed()) {
        await permissionView.click();
        await ctx.driver.pause(500);
      }

      // 전화 권한 허용 팝업
      const phonePopup = ctx.driver.$('android=new UiSelector().resourceId("com.android.permissioncontroller:id/content_container")');
      if (await phonePopup.isExisting() && await phonePopup.isDisplayed()) {
        const allowPhoneBtn = ctx.driver.$('android=new UiSelector().resourceId("com.android.permissioncontroller:id/permission_allow_button")');
        if (await allowPhoneBtn.isExisting()) await allowPhoneBtn.click();
        await ctx.driver.pause(500);
      }

      // 이름 입력
      const nameInput = ctx.driver.$('id=com.lcacApp:id/editTextName');
      await nameInput.waitForDisplayed({ timeout: 10000 });
      await nameInput.click();
      await nameInput.setValue(userName);
      const kbConfirmBtn = ctx.driver.$('android=new UiSelector().text("확인")');
      if (await kbConfirmBtn.isExisting()) await kbConfirmBtn.click();

      // 생년월일 + 성별 입력
      const birthInput = ctx.driver.$('id=com.lcacApp:id/editTextBirth');
      await birthInput.waitForDisplayed({ timeout: 5000 });
      await birthInput.click();
      await birthInput.setValue(userBirth);
      await ctx.driver.pressKeyCode(sex === '1' ? 8 : 9);

      // 통신사 선택
      const carrierOption = ctx.driver.$(`android=new UiSelector().text("${mobile}")`);
      await carrierOption.waitForDisplayed({ timeout: 10000 });
      await carrierOption.click();

      // 인증요청
      const requestAuthBtn = ctx.driver.$('id=com.lcacApp:id/buttonRequestAuth');
      await requestAuthBtn.waitForDisplayed({ timeout: 10000 });
      await requestAuthBtn.click();

      // 휴대폰 인증 동의
      const termsBtn = ctx.driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth');
      await termsBtn.waitForDisplayed({ timeout: 10000 });
      await termsBtn.click();

      // 인증 안내 확인
      const confirmBtn = ctx.driver.$('id=com.lcacApp:id/buttonBottomSheet');
      await confirmBtn.waitForDisplayed({ timeout: 10000 });
      await confirmBtn.click();

      // MO 문자 전송 후 로카앱 복귀
      await doMoAuthSend(ctx.driver);

      await ctx.driver.pause(2000);

      // 카드 비밀번호 입력
      await enterCardPw(ctx.driver, cardpw);

      // 간편번호 2회 입력
      await enterSimplePin(ctx.driver, simplePin);

      // 생체인증 등록 팝업 노출 확인
      const biometricDialog = ctx.driver.$('android=new UiSelector().resourceId("com.samsung.android.biometrics.app.setting:id/id_prompt_dialog")');
      await biometricDialog.waitForDisplayed({ timeout: 15000 });
      biometricShown = await biometricDialog.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(biometricShown, '간편번호 입력 완료 후 생체인증 등록 팝업이 노출되지 않음');
  });
});
