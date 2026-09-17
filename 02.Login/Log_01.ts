import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { getLatestOtpFromSms, doMoAuthSend } from '../00.Common/common.js';



const { name: userName, birth: userBirth, sex, cardpw, pw: simplePin, mobile } = await getUserInfo();

describe('시작하기, 로그인 점검 케이스 확인', () => {
  const { ctx, captureFailure } = useDriver('Log_01', { noReset: true });

  test('Log_01-1. 인증 > MO 인증 시, 문자메시지 내용 수정했을 때 인증 실패 확인', async (t) => {
    let actual = '';
    try {
      // 앱 재실행 (이전 실행 잔여 상태 없이 완전히 새로 시작)
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      const locaConfirmBtn = ctx.driver.$('//android.widget.Button[@resource-id="com.lcacApp:id/bt_loca_confirm"]');
      if (await locaConfirmBtn.isExisting() && await locaConfirmBtn.isDisplayed()) {
        await locaConfirmBtn.click();
      }

      const nameInput = ctx.driver.$('id=com.lcacApp:id/editTextName'); // 이름 입력
      await nameInput.waitForDisplayed();
      await nameInput.click();
      await nameInput.setValue(userName);

      const confirmBtn = ctx.driver.$('android=new UiSelector().text("확인")');
      await confirmBtn.waitForDisplayed();
      await confirmBtn.click();

      const birthInput = ctx.driver.$('id=com.lcacApp:id/editTextBirth'); // 생년월일 입력 
      await birthInput.waitForDisplayed();
      await birthInput.click();
      await birthInput.setValue(userBirth);
      await ctx.driver.pressKeyCode(sex === '1' ? 8 : 9); // 1(남)=KEYCODE_1, 2(여)=KEYCODE_2

      const sktMvno = ctx.driver.$(`android=new UiSelector().text("${mobile}")`); //통신사 선택 
      await sktMvno.waitForDisplayed();
      await sktMvno.click();

      const requestAuthBtn = ctx.driver.$('id=com.lcacApp:id/buttonRequestAuth');
      await requestAuthBtn.waitForDisplayed();
      await requestAuthBtn.click();

      const termsBtn = ctx.driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth');
      await termsBtn.waitForDisplayed();
      await termsBtn.click();

      const authcheck = ctx.driver.$('id=com.lcacApp:id/buttonBottomSheet');
      await authcheck.waitForDisplayed({ timeout: 10000 });
      await authcheck.click();

      const msgInput = ctx.driver.$('//android.widget.EditText[contains(@resource-id,"messaging")]');
      await msgInput.waitForDisplayed({ timeout: 15000 });
      await msgInput.click();
      await msgInput.addValue('abcd');

      const sendBtn = ctx.driver.$('//android.widget.ImageView[@resource-id="com.samsung.android.messaging:id/send_button_icon"]');
      await sendBtn.waitForDisplayed({ timeout: 15000 });
      await sendBtn.click();
      await ctx.driver.pause(2000);
      await ctx.driver.activateApp('com.lcacApp');

      // contains로 요소 찾고, getText로 전체 텍스트 가져오기
      const alertEl = ctx.driver.$('//android.widget.TextView[contains(@text,"문자인증에 실패하였습니다")]');
      await alertEl.waitForDisplayed({ timeout: 10000 });
      actual = await alertEl.getText();
      console.log('[actual text]', actual);

    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }

    // assert는 try-catch 밖에서: 실패 시 AssertionError가 node:test에 직접 전달됨
    const expected = '문자인증에 실패하였습니다.\n다시 시도하시겠습니까?';
    assert.strictEqual(actual, expected, `문구 불일치 → actual: "${actual}"`);
  });

  test('Log_01-2. 문자인증 실패 팝업에서 [확인]버튼 선택 시, 휴대폰인증 재시도 가능한지 확인', async (t) => {
    let actual = '';
    try {
      //Log_01-1. 이어서 - 문자인증 실패 다이얼로그의 "확인" 버튼
      const MessageFailBtn = ctx.driver.$('id=com.lcacApp:id/bt_loca_confirm');
      await MessageFailBtn.waitForDisplayed({ timeout: 10000 });
      await MessageFailBtn.click();

      //휴대폰 [인증 요청] 버튼 선택 
      const requestAuthBtn = ctx.driver.$('id=com.lcacApp:id/buttonRequestAuth');
      await requestAuthBtn.waitForDisplayed();
      await requestAuthBtn.click();

      const termsBtn = ctx.driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth');
      await termsBtn.waitForDisplayed({ timeout: 10000 });
      await termsBtn.click();

      // "휴대폰 인증 안내" 안내 바텀시트 - 여기의 확인 버튼은 buttonBottomSheet id를 씀
      const sendcomfirmBtn = ctx.driver.$('id=com.lcacApp:id/buttonBottomSheet');
      await sendcomfirmBtn.waitForDisplayed({ timeout: 15000 });
      await ctx.driver.pause(1000);
      await sendcomfirmBtn.click();

      // 안내에 따라 문자메시지 앱에서 전송 후 앱으로 복귀
      await doMoAuthSend(ctx.driver);

      const otp = await getLatestOtpFromSms(ctx.driver, '8100');
      console.log('[Log_01-2] 입력할 otp:', otp);

      // 인증번호 입력 바텀시트 EditText에 OTP 입력
      const otpInput = ctx.driver.$('id=com.lcacApp:id/et_bottom_sheet_auth_number_input_auth_number');
      await otpInput.waitForDisplayed({ timeout: 10000 });
      await otpInput.click();
      await otpInput.setValue(otp!);

      const authcheck = ctx.driver.$('id=com.lcacApp:id/buttonBottomSheet');
      await authcheck.waitForDisplayed({ timeout: 10000 });
      await authcheck.click();

    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }

    // 휴대폰인증 화면 내 '인증요청' 선택 후 mo인증되는지 확인
    const currentPackage = await ctx.driver.getCurrentPackage();
    assert.strictEqual(currentPackage, 'com.samsung.android.messaging', `예상 패키지 불일치: "${currentPackage}"`);
  });  
});
