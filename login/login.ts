import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';

const { name: userName, birth: userBirth, sex, cardpw, pw: simplePin, mobile } = await getUserInfo();

describe('시작하기, 로그인 점검 케이스 확인', () => {
  const { ctx, captureFailure } = useDriver();

  test('Log_01. 인증 > MO 인증 시, 문자메시지 내용 수정했을 때 인증 실패 확인', async (t) => {
    let actual = '';
    try {
      await ctx.driver.activateApp('com.lcacApp');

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

  test('Log_02. 시작하기 프로세스 > 카드 비밀번호 입력 후 간편번호 설정 페이지 출력 확인 ', async (t) => {
    let actual = '';
    try {
      //Log_01. 이어서 


    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }

    // assert는 try-catch 밖에서: 실패 시 AssertionError가 node:test에 직접 전달됨
    const expected = '문자인증에 실패하였습니다.\n다시 시도하시겠습니까?';
    assert.strictEqual(actual, expected, `문구 불일치 → actual: "${actual}"`);
  });  
});
