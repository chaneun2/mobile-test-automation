import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { enterSecureKeypadText } from '../00.Common/common.js';

const { name: userName, birth: userBirth, phone, jumin, mobile, userid, userpw: testPassword, userpw2 } = await getUserInfo();
// 항상 비밀번호1(testPassword)부터 시도. "기존 비밀번호와 동일" 거부되면 비밀번호2로 전환.
// 실제로 설정에 성공한 값을 여기 갱신해서 Log_14-2 로그인 테스트가 그대로 씀
let actualPassword = testPassword;

// noReset: true → 세 테스트가 앱 재시작 없이 상태를 이어받음
describe('Log_11~14. 인증 > 아이디(휴대폰 인증)', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_11', { noReset: true });

  test('Log_11-1. 아이디 로그인 > 아이디/비밀번호 설정 > 휴대폰 탭 시 본인인증(휴대폰 인증) 페이지 노출', async (t) => {
    let phoneTabShown = false;
    try {
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);
      
      const locaConfirmBtn = ctx.driver.$('//android.widget.Button[@resource-id="com.lcacApp:id/bt_loca_confirm"]');
      if (await locaConfirmBtn.isExisting() && await locaConfirmBtn.isDisplayed()) {
        await locaConfirmBtn.click();
      }
      const locaBtn = ctx.driver.$('//android.widget.Button[@resource-id="com.lcacApp:id/bt_loca_confirm"]');
      if (await locaBtn.isExisting() && await locaBtn.isDisplayed()) await locaBtn.click();

      // 아이디 로그인 탭
      const idLoginTab = ctx.driver.$('id=com.lcacApp:id/textButtonGoToLogin');
      await idLoginTab.waitForDisplayed({ timeout: 10000 });
      await idLoginTab.click();

      // 아이디 · 비밀번호 설정 탭
      const setIdPwBtn = ctx.driver.$('id=com.lcacApp:id/tv_login_id_pw_change');
      await setIdPwBtn.waitForDisplayed({ timeout: 5000 });
      await setIdPwBtn.click();

      // 휴대폰 탭
      const phoneTab = ctx.driver.$('android=new UiSelector().text("휴대폰")');
      await phoneTab.waitForDisplayed({ timeout: 5000 });
      await phoneTab.click();

      // 본인 인증(휴대폰 인증) 페이지 노출 확인: 페이지 내 휴대폰 탭 존재 여부로 판단
      await phoneTab.waitForDisplayed({ timeout: 10000 });
      phoneTabShown = await phoneTab.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }

    assert.ok(phoneTabShown, '휴대폰 탭 후 본인 인증(휴대폰 인증) 페이지 내 휴대폰 탭이 노출되지 않음');
  });

  test('Log_12,13. 정보 입력 > 휴대폰 인증 후 비밀번호 입력 페이지 진입 확인', async (t) => {
    let pwPageShown = false;
    try {
      // Log_11-1 종료 상태(본인인증 > 휴대폰 탭)에서 이어서 진행
      const nameInput = ctx.driver.$('id=com.lcacApp:id/lcet_mobile_phone_auth_name');
      await nameInput.waitForDisplayed({ timeout: 10000 });
      await nameInput.click();
      await nameInput.setValue(userName);

      const juminFrontInput = ctx.driver.$('id=com.lcacApp:id/et_mobile_phone_auth_front_resident_registration_number');
      await juminFrontInput.waitForDisplayed({ timeout: 5000 });
      await juminFrontInput.click();
      await juminFrontInput.setValue(userBirth);

      const juminBackInput = ctx.driver.$('id=com.lcacApp:id/et_mobile_phone_auth_back_resident_registration_number');
      await juminBackInput.waitForDisplayed({ timeout: 5000 });
      await juminBackInput.click();
      await juminBackInput.setValue(jumin);

      // 주민번호 뒷자리 입력 완료 시 "통신사 선택" 바텀시트가 자동으로 뜸 (드롭다운 버튼 클릭 불필요)
      console.log('[Log_12-1] 선택할 통신사(mobile):', JSON.stringify(mobile));
      const mobileOption = ctx.driver.$(`android=new UiSelector().text("${mobile}")`);
      await mobileOption.waitForDisplayed({ timeout: 15000 });
      await mobileOption.click();

      const requestAuthBtn = ctx.driver.$('id=com.lcacApp:id/bt_mobile_phone_auth_bottom_auth');
      await requestAuthBtn.waitForDisplayed({ timeout: 5000 });
      await requestAuthBtn.click();

      const agreeBtn = ctx.driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth');
      await agreeBtn.waitForDisplayed({ timeout: 10000 });
      await agreeBtn.click();

      // 비밀번호 입력 페이지 노출 확인
      const pwPage = ctx.driver.$('//android.widget.TextView[contains(@text,"비밀번호")]');
      await pwPage.waitForDisplayed({ timeout: 10000 });
      pwPageShown = await pwPage.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }

    assert.ok(pwPageShown, 'SMS 인증번호 입력 후 비밀번호 입력 페이지가 노출되지 않음');
  });
  test('Log_14-1. 변경 비밀번호 설정 후 완료 화면 노출', async (t) => {
    let actual = '';
    try {
      // 선행: 비밀번호 입력 페이지에 있어야 함
      // TODO: 앱을 비밀번호 입력 페이지까지 진행하는 flow 추가 필요 (Log_22 flow 재사용)

      // 보안키패드(transKeypad)라 setValue가 아니라 키를 직접 탭해서 입력해야 함
      const pwInput = ctx.driver.$('id=com.lcacApp:id/tv_id_password_input_change_password');
      await pwInput.waitForDisplayed({ timeout: 10000 });
      await pwInput.click();
      await enterSecureKeypadText(ctx.driver, testPassword);

      const pwConfirmInput = ctx.driver.$('id=com.lcacApp:id/tv_id_password_input_change_password_confirm');
      await pwConfirmInput.waitForDisplayed({ timeout: 5000 });
      await pwConfirmInput.click();
      await enterSecureKeypadText(ctx.driver, testPassword);

      const confirmBtn = ctx.driver.$('android=new UiSelector().text("확인")');
      await confirmBtn.waitForDisplayed({ timeout: 5000 });
      await confirmBtn.click();

      // "기존 비밀번호와 동일하게 설정할 수 없습니다." 팝업이 뜨면(입력완료 후 확인 눌렀을 때 노출)
      // 같은 값으로 재시도하면 무조건 또 거부되므로, 비밀번호2로 전환해서 재제출
      try {
        const samePwPopup = ctx.driver.$('//android.widget.TextView[contains(@text,"기존비밀번호와 동일하게 설정할 수 없습니다.")]');
        await samePwPopup.waitForDisplayed({ timeout: 2000 });

        const samePwOkBtn = ctx.driver.$('id=com.lcacApp:id/bt_loca_confirm');
        await samePwOkBtn.waitForDisplayed({ timeout: 3000 });
        await samePwOkBtn.click();

        actualPassword = userpw2;
        console.log('[Log_14-1] 기존 비밀번호와 동일 → 비밀번호2로 재시도:', actualPassword);

        await pwInput.waitForDisplayed({ timeout: 5000 });
        await pwInput.click();
        await enterSecureKeypadText(ctx.driver, actualPassword);

        await pwConfirmInput.waitForDisplayed({ timeout: 5000 });
        await pwConfirmInput.click();
        await enterSecureKeypadText(ctx.driver, actualPassword);

        await confirmBtn.waitForDisplayed({ timeout: 5000 });
        await confirmBtn.click();
      } catch (retryErr) {
        console.log('[Log_14-1] 동일 비밀번호 재시도 중 에러:', retryErr);
      }

      // 완료 화면("아이디・비밀번호가 설정되었습니다.") 노출 확인
      const completeMsg = ctx.driver.$('id=com.lcacApp:id/tv_default_setting_complete_msg');
      await completeMsg.waitForDisplayed({ timeout: 10000 });
      actual = await completeMsg.getText();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }

    const expected = '아이디·비밀번호가\n설정되었습니다.';
    assert.strictEqual(actual, expected, `문구 불일치 → actual: "${actual}"`);
  });

  test('Log_14-2. 변경된 비밀번호로 아이디 로그인 시 홈 화면 노출', async (t) => {
    let homePageShown = false;
    try {
      // Log_14-1 종료 상태(설정 완료 화면 노출)에서 이어서 진행
      const completeConfirmBtn = ctx.driver.$('id=com.lcacApp:id/bt_default_setting_complete_confirm');
      await completeConfirmBtn.waitForDisplayed({ timeout: 5000 });
      await completeConfirmBtn.click();

      // 아이디 로그인 화면에서 아이디 / 변경한 비밀번호 입력
      const idInput = ctx.driver.$('id=com.lcacApp:id/et_id');
      await idInput.waitForDisplayed({ timeout: 10000 });
      await idInput.click();
      await idInput.setValue(userid);

      // 보안키패드(tk_editText)라 설정 화면과 동일하게 키를 직접 탭해서 입력.
      // 입력완료가 로그인 제출까지 겸함 (별도 로그인 버튼 없음)
      const pwInput = ctx.driver.$('id=com.lcacApp:id/tk_editText');
      await pwInput.waitForDisplayed({ timeout: 5000 });
      await pwInput.click();
      await enterSecureKeypadText(ctx.driver, actualPassword);

      // 홈 화면 노출 확인
      const homeViewPager = ctx.driver.$('id=com.lcacApp:id/vp_main');
      await homeViewPager.waitForDisplayed({ timeout: 10000 });
      homePageShown = await homeViewPager.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }

    assert.ok(homePageShown, '변경된 비밀번호로 아이디 로그인 후 홈 화면이 노출되지 않음');
  });

});
