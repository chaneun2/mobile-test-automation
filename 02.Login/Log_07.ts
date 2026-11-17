import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
const { pw: simplePin } = await getUserInfo();

describe('시작하기 > 전체메뉴 > 설정 > 자동로그인 ON 점검', () => {
  // Log_06 종료 상태(자동로그인 OFF, 홈 화면)에서 이어서 진행 (자동로그인 OFF이므로 앱 재시작 후 PIN 로그인 처리)
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_07', { noReset: true });

  test('Log_07-1. 앱 재실행 후 설정에서 자동로그인 ON 변경', async (t) => {
    let autoLoginOn = false;
    try {
      // 앱 재실행 — 자동로그인 OFF 상태이므로 간편번호 로그인 화면이 노출됨
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 자동로그인이 꺼져 있으면 간편번호 로그인 화면이 뜨므로 먼저 로그인
      // isExisting() 대신 waitForExist로 앱 로딩 완료 대기 (Log_06 직후 실행 시 로딩 지연 대응)
      const pinLoginPage = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호 로그인")]');
      const pinExists = await pinLoginPage.waitForExist({ timeout: 6000 }).then(() => true).catch(() => false);
      if (pinExists) {
        for (const digit of simplePin) {
          const key = ctx.driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
          await key.waitForDisplayed({ timeout: 5000 });
          await key.click();
        }
        await ctx.driver.pause(2000);

        // 앱 알림 동의 팝업 (앱 리뉴얼 후 추가된 화면)
        const checkbox = ctx.driver.$('//android.widget.TextView[@text="전체 동의"]');
        const checkboxExists = await checkbox.waitForExist({ timeout: 5000 }).then(() => true).catch(() => false);
        if (checkboxExists) {
          await checkbox.click();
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

        // PIN 입력 후 홈 화면 진입 대기
        await ctx.driver.$('id=com.lcacApp:id/vp_main').waitForDisplayed({ timeout: 10000 });
      }

      // 홈 화면 우상단 전체메뉴(햄버거) 버튼 클릭
      const menuBtn = ctx.driver.$('//androidx.compose.ui.platform.ComposeView[@resource-id="com.lcacApp:id/cv_main_header"]/android.view.View/android.view.View/android.view.View[4]');
      await menuBtn.waitForDisplayed({ timeout: 12000 });
      await menuBtn.click();
      await ctx.driver.pause(2000);

      // 전체메뉴에서 "설정" 버튼 클릭
      const settingMenu = ctx.driver.$('//android.widget.TextView[@text="설정"]');
      await settingMenu.waitForDisplayed({ timeout: 10000 });
      await settingMenu.click();

      // 자동로그인 체크박스 확인 → 꺼져 있으면 ON으로 변경
      const autoLoginCheckbox = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/cb_auto_login")');
      await autoLoginCheckbox.waitForDisplayed({ timeout: 10000 });
      if ((await autoLoginCheckbox.getAttribute('checked')) === 'false') {
        await autoLoginCheckbox.click();
        await ctx.driver.pause(1000);
        // 자동로그인 ON 전환 시 확인 팝업 미노출 케이스 대응 (노출되면 클릭, 없으면 skip)
        const confirmBtn = ctx.driver.$('id=com.lcacApp:id/bt_loca_confirm');
        if (await confirmBtn.isExisting() && await confirmBtn.isDisplayed()) {
          await confirmBtn.click();
          await ctx.driver.pause(1000);
        }
      }

      // 최종 상태 확인: ON이면 PASS, OFF이면 FAIL
      const autoLoginCheckboxFinal = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/cb_auto_login")');
      await autoLoginCheckboxFinal.waitForDisplayed({ timeout: 5000 });
      autoLoginOn = (await autoLoginCheckboxFinal.getAttribute('checked')) === 'true';
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(autoLoginOn, '자동로그인 설정이 ON으로 변경되지 않음');
  });
});
