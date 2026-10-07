import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('앱 실행 > 내 명의 휴대폰이 아니라면 버튼 클릭 점검', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_15', { noReset: true });

  test('Log_15-1. 앱 완전 초기화 후 실행 > 내 명의 휴대폰이 아니라면 버튼 클릭 > 다음 화면 노출', async (t) => {
    let nextPageShown = false;
    try {
      // 앱 완전 초기화 (로그인 정보·설정 전체 삭제) 후 실행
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

      // "내 명의 휴대폰이 아니라면" 버튼 클릭
      const cardAuthBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/textButtonCardAuth")');
      await cardAuthBtn.waitForDisplayed({ timeout: 10000 });
      await cardAuthBtn.click();

      // 인증하기 버튼 노출 확인
      const nextScreen = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_auth_button")');
      await nextScreen.waitForDisplayed({ timeout: 10000 });
      nextPageShown = await nextScreen.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(nextPageShown, '"내 명의 휴대폰이 아니라면" 버튼 클릭 후 인증하기 버튼이 노출되지 않음');
  });
});
