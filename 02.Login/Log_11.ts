import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('인증 > 아이디 비밀번호 설정 > 본인인증 화면 노출', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_11', { noReset: true });

  test('Log_11-1. 인증 > 아이디 비밀번호 설정 > 본인인증 화면 노출', async (t) => {
    let phoneAuthShown = false;
    try {
      // 선행 조건: 앱 최초 실행 상태, 로그인 이력 없는 상태
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.execute('mobile: clearApp', { appId: 'com.lcacApp' });
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(3000);

      // 초기 팝업 처리 (동의, 알림, 권한)
      const agreePopup = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/layoutContent")');
      if (await agreePopup.isExisting() && await agreePopup.isDisplayed()) {
        await ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")').click();
        await ctx.driver.pause(5000);
      }
      const notiAllow = ctx.driver.$('android=new UiSelector().resourceId("com.android.permissioncontroller:id/permission_allow_button")');
      if (await notiAllow.isExisting() && await notiAllow.isDisplayed()) { await notiAllow.click(); await ctx.driver.pause(500); }
      const permView = ctx.driver.$('android=new UiSelector().className("android.view.View").instance(1)');
      if (await permView.isExisting() && await permView.isDisplayed()) { await permView.click(); await ctx.driver.pause(5000); }
      const notiAllow2 = ctx.driver.$('android=new UiSelector().resourceId("com.android.permissioncontroller:id/permission_allow_button")');
      if (await notiAllow2.isExisting() && await notiAllow2.isDisplayed()) { await notiAllow2.click(); await ctx.driver.pause(500); }

      // 1. 아이디 로그인 탭 클릭
      const idLoginTab = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/textButtonGoToLogin")');
      await idLoginTab.waitForDisplayed({ timeout: 10000 });
      await idLoginTab.click();
      await ctx.driver.pause(1000);

      // 2. 아이디 비밀번호 설정 탭 클릭
      const idPwChangeBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tv_login_id_pw_change")');
      await idPwChangeBtn.waitForDisplayed({ timeout: 10000 });
      await idPwChangeBtn.click();
      await ctx.driver.pause(1000);

      // 기대결과: 본인인증 화면(이름 입력란) 노출되어야 함
      const nameInput = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/lcet_mobile_phone_auth_name")');
      await nameInput.waitForDisplayed({ timeout: 10000 });
      phoneAuthShown = await nameInput.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(phoneAuthShown, '아이디 비밀번호 설정 탭 후 본인인증 화면이 노출되지 않음');
  });
});
