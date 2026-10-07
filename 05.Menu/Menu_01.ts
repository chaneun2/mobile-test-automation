import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMoAuthSend, enterCardPw, enterSimplePin } from '../00.Common/common.js';
import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

const { name: userName, birth: userBirth, sex, mobile, cardpw, pw: simplePin } = await getUserInfo();

describe('전체메뉴 > 카드 > 이용내역', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Menu_01', { noReset: true });

  test('Menu_01-0. 앱 완전 초기화 후 정상 가입·로그인 > 홈 화면 진입', async (t) => {
    let homePageShown = false;
    try {
      // 앱 완전 초기화 후 실행
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.execute('mobile: clearApp', { appId: 'com.lcacApp' });
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 1. 동의 여부 팝업 처리
      const agreePopup = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/layoutContent")');
      if (await agreePopup.isExisting() && await agreePopup.isDisplayed()) {
        const agreeBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
        if (await agreeBtn.isExisting()) await agreeBtn.click();
        await ctx.driver.pause(500);
      }

      // 2. 알림 허용 팝업 처리
      const notiPopup = ctx.driver.$('android=new UiSelector().resourceId("com.android.permissioncontroller:id/content_container")');
      if (await notiPopup.isExisting() && await notiPopup.isDisplayed()) {
        const allowBtn = ctx.driver.$('android=new UiSelector().resourceId("com.android.permissioncontroller:id/permission_allow_button")');
        if (await allowBtn.isExisting()) await allowBtn.click();
        await ctx.driver.pause(500);
      }

      // 3. 권한 허용 팝업 확인 버튼 처리
      const permissionView = ctx.driver.$('android=new UiSelector().className("android.view.View").instance(1)');
      if (await permissionView.isExisting() && await permissionView.isDisplayed()) {
        await permissionView.click();
        await ctx.driver.pause(500);
      }

      // 4. 전화 권한 허용 팝업 처리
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

      // 키보드 확인 버튼으로 이름 입력 완료
      const kbConfirmBtn = ctx.driver.$('android=new UiSelector().text("확인")');
      if (await kbConfirmBtn.isExisting()) await kbConfirmBtn.click();

      // 생년월일 입력
      const birthInput = ctx.driver.$('id=com.lcacApp:id/editTextBirth');
      await birthInput.waitForDisplayed({ timeout: 5000 });
      await birthInput.click();
      await birthInput.setValue(userBirth);

      // 성별 입력 (주민번호 뒷자리 첫 번째 숫자: 1=남, 2=여)
      await ctx.driver.pressKeyCode(sex === '1' ? 8 : 9);

      // 통신사 선택 (생년월일+성별 입력 완료 시 바텀시트 자동 노출)
      const carrierOption = ctx.driver.$(`android=new UiSelector().text("${mobile}")`);
      await carrierOption.waitForDisplayed({ timeout: 10000 });
      await carrierOption.click();

      // 인증요청 버튼 클릭
      const requestAuthBtn = ctx.driver.$('id=com.lcacApp:id/buttonRequestAuth');
      await requestAuthBtn.waitForDisplayed({ timeout: 10000 });
      await requestAuthBtn.click();

      // 휴대폰 인증 이용약관 동의 버튼 클릭
      const termsBtn = ctx.driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth');
      await termsBtn.waitForDisplayed({ timeout: 10000 });
      await termsBtn.click();

      // 인증 안내 확인 버튼 클릭
      const confirmBtn = ctx.driver.$('id=com.lcacApp:id/buttonBottomSheet');
      await confirmBtn.waitForDisplayed({ timeout: 10000 });
      await confirmBtn.click();

      // MO 문자 전송 후 로카앱 복귀
      await doMoAuthSend(ctx.driver);

      // 카드 비밀번호 입력
      await enterCardPw(ctx.driver, cardpw);

      // 간편번호 2회 입력 (신규 설정)
      await enterSimplePin(ctx.driver, simplePin);

      // 지문인증 팝업 닫기 (노출 시)
      const cancelBtn = ctx.driver.$('id=com.samsung.android.biometrics.app.setting:id/button_cancel');
      if (await cancelBtn.isExisting()) await cancelBtn.click();
      await ctx.driver.pause(1000);

      // 홈 화면 노출 확인
      const homeNavBtn = ctx.driver.$('//androidx.compose.ui.platform.ComposeView[@resource-id="com.lcacApp:id/main_footer"]/android.view.View/android.view.View[1]');
      await homeNavBtn.waitForDisplayed({ timeout: 15000 });
      homePageShown = (await homeNavBtn.getAttribute('clickable')) === 'true';
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(homePageShown, '앱 초기화 후 정상 로그인 시 홈 화면이 노출되지 않음');
  });

  test('Menu_01-1. 앱 재시작 후 전체메뉴 버튼 진입 확인', async (t) => {
    let menuShown = false;
    try {
      // 앱 재시작 (자동로그인 ON 상태 → 홈 화면 바로 진입)
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 전체메뉴 진입
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(1000);

      // 전체메뉴 화면 노출 확인 (메뉴 내 카드 카테고리 텍스트 존재 여부로 판단)
      const menuCategory = ctx.driver.$('//android.widget.TextView[@text="카드"]');
      await menuCategory.waitForDisplayed({ timeout: 10000 });
      menuShown = await menuCategory.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(menuShown, '앱 재시작 후 전체메뉴 화면이 노출되지 않음');
  });

  test('Menu_01. 카드매니저 진입 확인', async (t) => {
    try {
      await ctx.driver.pause(1000);
      await tapMenuItemOnce(ctx.driver, '카드', '카드매니저');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
