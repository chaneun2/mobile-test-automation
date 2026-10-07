import { test, describe } from 'node:test';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMobilePhoneAuth, enterSimplePin } from '../00.Common/common.js';

// 선행조건: 간편번호 설정된 상태
const { name: userName, birth: userBirth, jumin, pw: simplePin, mobile } = await getUserInfo();

describe('Log_18. 로그인 > 로그인(간편번호 재설정)', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_28');

  test('Log_28-1. 간편번호 재설정 완료', async (t) => {
    try {
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      const settingTab = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호 설정")]');
      await settingTab.waitForDisplayed({ timeout: 10000 });
      await settingTab.click();

      const resetTab = ctx.driver.$('android=new UiSelector().text("간편번호 재설정")');
      await resetTab.waitForDisplayed({ timeout: 5000 });
      await resetTab.click();

      await doMobilePhoneAuth(ctx.driver, { name: userName, birth: userBirth, jumin, mobile });
      await enterSimplePin(ctx.driver, simplePin);

      const completePage = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호가 설정되었습니다")]');
      await completePage.waitForDisplayed({ timeout: 10000 });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('Log_28-2-1. 완료 페이지 생체 시트 [X] 탭 시 간편번호 로그인 페이지 노출', async (t) => {
    try {
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      const settingTab = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호 설정")]');
      await settingTab.waitForDisplayed({ timeout: 10000 });
      await settingTab.click();

      const resetTab = ctx.driver.$('android=new UiSelector().text("간편번호 재설정")');
      await resetTab.waitForDisplayed({ timeout: 5000 });
      await resetTab.click();

      await doMobilePhoneAuth(ctx.driver, { name: userName, birth: userBirth, jumin, mobile });
      await enterSimplePin(ctx.driver, simplePin);

      // 생체 인증 등록 시트 X 탭
      const closeBtn = ctx.driver.$('//android.widget.ImageButton[@content-desc="닫기"]');
      await closeBtn.waitForDisplayed({ timeout: 10000 });
      await closeBtn.click();

      // 간편번호 로그인 페이지 노출 확인
      const pinKeypad = ctx.driver.$(`//android.widget.ImageView[@content-desc="${simplePin[0]}"]`);
      await pinKeypad.waitForDisplayed({ timeout: 10000 });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('Log_28-2-2. 완료 페이지 [확인] 탭 시 간편번호 로그인 페이지 노출', async (t) => {
    try {
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      const settingTab = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호 설정")]');
      await settingTab.waitForDisplayed({ timeout: 10000 });
      await settingTab.click();

      const resetTab = ctx.driver.$('android=new UiSelector().text("간편번호 재설정")');
      await resetTab.waitForDisplayed({ timeout: 5000 });
      await resetTab.click();

      await doMobilePhoneAuth(ctx.driver, { name: userName, birth: userBirth, jumin, mobile });
      await enterSimplePin(ctx.driver, simplePin);

      // [확인] 버튼 탭
      const confirmBtn = ctx.driver.$('android=new UiSelector().text("확인")');
      await confirmBtn.waitForDisplayed({ timeout: 10000 });
      await confirmBtn.click();

      // 간편번호 로그인 페이지 노출 확인
      const pinKeypad = ctx.driver.$(`//android.widget.ImageView[@content-desc="${simplePin[0]}"]`);
      await pinKeypad.waitForDisplayed({ timeout: 10000 });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });
});
