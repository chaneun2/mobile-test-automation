import { test, describe } from 'node:test';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';

const { name: userName, birth: userBirth, sex, cardpw, pw: simplePin, mobile } = await getUserInfo();

describe('앱 로그인', () => {
  const { ctx, captureFailure } = useDriver();

  test('앱 실행 및 이름/생년월일 입력', async (t) => {
    try {
      await ctx.driver.activateApp('com.lcacApp');

      const locaConfirmBtn = ctx.driver.$('//android.widget.Button[@resource-id="com.lcacApp:id/bt_loca_confirm"]');
      if (await locaConfirmBtn.isExisting() && await locaConfirmBtn.isDisplayed()) {
        await locaConfirmBtn.click();
      }

      const nameInput = ctx.driver.$('id=com.lcacApp:id/editTextName');
      await nameInput.waitForDisplayed();
      await nameInput.click();
      await nameInput.setValue(userName);

      const confirmBtn = ctx.driver.$('android=new UiSelector().text("확인")');
      await confirmBtn.waitForDisplayed();
      await confirmBtn.click();

      const birthInput = ctx.driver.$('id=com.lcacApp:id/editTextBirth');
      await birthInput.waitForDisplayed();
      await birthInput.click();
      await birthInput.setValue(userBirth);
      await ctx.driver.pressKeyCode(sex === '1' ? 8 : 9); // 1(남)=KEYCODE_1, 2(여)=KEYCODE_2
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('통신사 선택 및 인증 요청', async (t) => {
    try {
      const sktMvno = ctx.driver.$(`android=new UiSelector().text("${mobile}")`);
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
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('SMS 전송', async (t) => {
    try {
      const sendBtn = ctx.driver.$('//android.widget.ImageView[@resource-id="com.samsung.android.messaging:id/send_button_icon"]');
      await sendBtn.waitForDisplayed({ timeout: 15000 });
      await sendBtn.click();
      await ctx.driver.pause(2000);
      await ctx.driver.activateApp('com.lcacApp');
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('카드비번 및 간편비번 입력', async (t) => {
    try {
      for (const digit of cardpw) {
        const key = ctx.driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
        await key.waitForDisplayed({ timeout: 5000 });
        await key.click();
      }

      for (const digit of simplePin) {
        await ctx.driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`).click();
      }
      for (const digit of simplePin) {
        await ctx.driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`).click();
      }
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('초기화면 복귀', async (t) => {
    try {
      try {
        const biometricSkipBtn = ctx.driver.$('id=com.samsung.android.biometrics.app.setting:id/button_negative');
        await biometricSkipBtn.waitForDisplayed({ timeout: 3000 });
        await biometricSkipBtn.click();
      } catch {}

      await ctx.driver.pause(5000);

      try {
        const closeBtn = ctx.driver.$('//android.widget.Button[@content-desc="페이지 닫기"]');
        await closeBtn.waitForDisplayed({ timeout: 2000 });
        await closeBtn.click();
      } catch {}

      try {
        const laterBtn = ctx.driver.$('//android.widget.Button[@resource-id="btn_ui" and @text="다음에"]');
        await laterBtn.waitForDisplayed({ timeout: 2000 });
        await laterBtn.click();
      } catch {}

      await ctx.driver.back();
      await ctx.driver.back();
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });
});
