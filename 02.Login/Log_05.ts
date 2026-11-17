import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
const { pw: simplePin } = await getUserInfo();

describe('시작하기 > 전체메뉴 > 설정 > 자동로그인 OFF 점검', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_05', { noReset: true });

  test('Log_05-1. 앱 재실행 후 설정에서 자동로그인 OFF 변경', async (t) => {
    let autoLoginOff = false;
    try {
      // 앱 재실행 (Log_04 잔여 상태 초기화)
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 자동로그인이 꺼져 있으면 간편번호 로그인 화면이 뜨므로 먼저 로그인
      const pinLoginPage = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호 로그인")]');
      const pinExists = await pinLoginPage.waitForExist({ timeout: 6000 }).then(() => true).catch(() => false);
      if (pinExists) {
        for (const digit of simplePin) {
          const key = ctx.driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
          await key.waitForDisplayed({ timeout: 5000 });
          await key.click();
        }
        await ctx.driver.pause(2000);

        // 지문인증 팝업 취소 (노출 시)
        const biometricCancel = ctx.driver.$('id=com.samsung.android.biometrics.app.setting:id/button_negative');
        if (await biometricCancel.isExisting()) await biometricCancel.click();
        await ctx.driver.pause(1000);
      }

      // 앱 알림 동의 팝업 — PIN 로그인 여부와 무관하게 체크 (홈 화면 위에 뜰 수 있음)
      const agreeCheckbox = ctx.driver.$('//android.widget.TextView[@text="전체 동의"]');
      const agreePopupExists = await agreeCheckbox.waitForExist({ timeout: 5000 }).then(() => true).catch(() => false);
      if (agreePopupExists) {
        await agreeCheckbox.waitForDisplayed({ timeout: 3000 });
        await agreeCheckbox.click();
        await ctx.driver.pause(500);
        const nextBtn = ctx.driver.$('android=new UiSelector().className("android.view.View").instance(9)');
        await nextBtn.waitForDisplayed({ timeout: 5000 });
        await nextBtn.click();
        await ctx.driver.pause(500);
        const agreeBtn = ctx.driver.$('android=new UiSelector().className("android.view.View").instance(2)');
        await agreeBtn.waitForDisplayed({ timeout: 5000 });
        await agreeBtn.click();
        await ctx.driver.pause(1000);
      }

      // 홈 화면 대기
      await ctx.driver.$('id=com.lcacApp:id/vp_main').waitForDisplayed({ timeout: 10000 });

      // 홈 화면 우상단 전체메뉴(햄버거) 버튼 클릭
      const menuBtn = ctx.driver.$('//androidx.compose.ui.platform.ComposeView[@resource-id="com.lcacApp:id/cv_main_header"]/android.view.View/android.view.View/android.view.View[4]');
      await menuBtn.waitForDisplayed({ timeout: 12000 });
      await menuBtn.click();
      await ctx.driver.pause(2000);

      // 전체메뉴에서 "설정" 버튼 클릭
      const settingMenu = ctx.driver.$('//android.widget.TextView[@text="설정"]');
      await settingMenu.waitForDisplayed({ timeout: 10000 });
      await settingMenu.click();
      await ctx.driver.pause(2000);

      // 자동로그인 체크박스 확인 → 켜져 있으면 OFF로 변경
      const autoLoginCheckbox = ctx.driver.$('id=com.lcacApp:id/cb_auto_login');
      await autoLoginCheckbox.waitForDisplayed({ timeout: 10000 });
      if ((await autoLoginCheckbox.getAttribute('checked')) === 'true') {
        await autoLoginCheckbox.click();
      }

      // 자동로그인 변경 확인 팝업 확인 버튼
      const confirmBtn = ctx.driver.$('id=com.lcacApp:id/bt_loca_confirm');
      await confirmBtn.waitForDisplayed({ timeout: 10000 });
      await confirmBtn.click();

      // 변경 후 체크박스가 OFF 상태인지 확인
      await autoLoginCheckbox.waitForDisplayed({ timeout: 5000 });
      autoLoginOff = (await autoLoginCheckbox.getAttribute('checked')) === 'false';
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(autoLoginOff, '자동로그인 설정이 OFF로 변경되지 않음');
  });
});
