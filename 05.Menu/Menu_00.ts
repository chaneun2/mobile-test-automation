import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMoAuthSend, enterCardPw, enterSimplePin } from '../00.Common/common.js';

const { name: userName, birth: userBirth, sex, mobile, cardpw, pw: simplePin } = await getUserInfo();

describe('앱 완전 초기화 > 정상 등록·로그인 > 전체메뉴 진입 점검', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Menu_00', { noReset: true });

  test('Menu_00. 앱 완전 초기화 후 정상 등록 완료 > 전체메뉴 화면 진입', async (t) => {
    let menuShown = false;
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

      // 앱 최초 실행 추가 동의 팝업 처리 (신규)
      const initConfirmBtn = ctx.driver.$('//android.widget.Button[@resource-id="com.lcacApp:id/bt_loca_confirm"]');
      const initConfirmExists = await initConfirmBtn.waitForExist({ timeout: 5000 }).then(() => true).catch(() => false);
      if (initConfirmExists) {
        await initConfirmBtn.waitForDisplayed({ timeout: 3000 });
        await initConfirmBtn.click();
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

      // 카드 비밀번호 입력
      await enterCardPw(ctx.driver, cardpw);

      // 간편번호 2회 입력
      await enterSimplePin(ctx.driver, simplePin);
      await ctx.driver.pause(2000);

      // 지문인증 팝업 닫기 (노출 시)
      const cancelBtn = ctx.driver.$('id=com.samsung.android.biometrics.app.setting:id/button_cancel');
      if (await cancelBtn.isExisting()) await cancelBtn.click();
      await ctx.driver.pause(9000);

      // 앱 재시작 후 10초 대기
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(5000);


            // 체크박스 > 다음 > 확인 (앱 리뉴얼 후 추가된 화면)
      const checkbox = ctx.driver.$('//android.widget.TextView[@text="전체 동의"]');
      const checkboxExists = await checkbox.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false);
      if (checkboxExists) {
        await checkbox.waitForDisplayed({ timeout: 5000 });
        await checkbox.click();
        await ctx.driver.pause(5000);
        const nextBtn = ctx.driver.$('//android.widget.TextView[@text="다음"]');
        await nextBtn.waitForDisplayed({ timeout: 5000 });
        await nextBtn.click();
        await ctx.driver.pause(5000);
        const agreeBtn = ctx.driver.$('//android.widget.TextView[@text="확인"]');
        await agreeBtn.waitForDisplayed({ timeout: 5000 });
        await agreeBtn.click();
        await ctx.driver.pause(4000);
      }

      // 전체메뉴 버튼 클릭
      await ctx.driver.pause(10000);
      const fullMenuBtn = ctx.driver.$('//androidx.compose.ui.platform.ComposeView[@resource-id="com.lcacApp:id/cv_main_header"]/android.view.View/android.view.View/android.view.View[4]');
      await fullMenuBtn.waitForDisplayed({ timeout: 10000 });
      await fullMenuBtn.click();

      // 전체메뉴 화면 노출 확인
      const menuCategory = ctx.driver.$('android=new UiSelector().text("카드")');
      await menuCategory.waitForDisplayed({ timeout: 15000 });
      menuShown = await menuCategory.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(menuShown, '전체메뉴 화면이 노출되지 않음');
  });
});
