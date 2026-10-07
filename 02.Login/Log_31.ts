import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { tapMainMenu } from '../00.Common/common.js';

// 선행조건: 간편번호 설정된 상태 (자동 로그인 여부는 무관 - 로그인 화면이면 먼저 로그인함)
const { pw: simplePin } = await getUserInfo();

describe('Log_21. 로그인 > 로그인(자동) > 로그아웃', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_31');

  test('Log_31-1. 자동로그인 OFF 변경 후 앱 재실행 시 간편번호 로그인 페이지 노출', async (t) => {
    let loginPageShown = false;
    try {
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 자동로그인이 꺼져있어 간편번호 로그인 화면이 뜨는 경우 먼저 로그인
      const pinLoginPage = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호 로그인")]');
      if (await pinLoginPage.isExisting()) {
        for (const digit of simplePin) {
          const key = ctx.driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
          await key.waitForDisplayed({ timeout: 5000 });
          await key.click();
        }
        await ctx.driver.pause(1000);
      }

      // 전체메뉴 > 설정 > 자동 로그인 OFF
      await tapMainMenu(ctx.driver);

      const settingMenu = ctx.driver.$('//android.widget.TextView[contains(@text,"설정")]');
      await settingMenu.waitForDisplayed({ timeout: 10000 });
      await settingMenu.click();

      const autoLoginCheckbox = ctx.driver.$('id=com.lcacApp:id/cb_auto_login');
      await autoLoginCheckbox.waitForDisplayed({ timeout: 10000 });
      if ((await autoLoginCheckbox.getAttribute('checked')) === 'true') {
        await autoLoginCheckbox.click();
      }
      const settingConfirmBtn = ctx.driver.$('id=com.lcacApp:id/bt_loca_confirm');
      await settingConfirmBtn.waitForDisplayed({ timeout: 10000 });
      await settingConfirmBtn.click();

      // 앱 재실행 (자동 로그인 꺼졌으니 간편번호 로그인 화면 노출)
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 간편번호 로그인 페이지 노출 확인
      const loginPage = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호 로그인")]');
      await loginPage.waitForDisplayed({ timeout: 10000 });
      loginPageShown = await loginPage.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }

    assert.ok(loginPageShown, '자동로그인 OFF 후 앱 재실행 시 간편번호 로그인 페이지가 노출되지 않음');
  });
});
