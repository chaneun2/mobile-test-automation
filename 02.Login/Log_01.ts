import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMoAuthStart } from '../00.Common/common.js';

const { name: userName, birth: userBirth, sex, mobile } = await getUserInfo();

describe('인증 > MO 인증 실패', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_01', { noReset: true });

  test('Log_01-1. 인증 > MO 인증 실패', async (t) => {
    let failPopupShown = false;
    try {
      // 선행 조건: 앱 최초 실행 상태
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

      // 1. 본인인증 페이지 > 이름/생년월일/성별/통신사 입력 > 휴대폰 인증 완료
      await doMoAuthStart(ctx.driver, { name: userName, birth: userBirth, sex, mobile });

      // MO 인증 문자 내용 수정 후 발송 (문자 변조로 인증 실패 유도)
      // Samsung Messages 앱 로딩 대기
      await ctx.driver.pause(10000);
      // 텍스트 입력창 — 삼성 메시지 앱 버전에 따라 resource-id가 다를 수 있으므로 EditText 클래스로 탐색
      const msgField = ctx.driver.$('android=new UiSelector().className("android.widget.EditText")');
      await msgField.waitForDisplayed({ timeout: 30000 });
      await msgField.clearValue();
      await msgField.setValue('FAIL_AUTH_WRONG_TEXT');
      await ctx.driver.pause(500);
      const sendBtn = ctx.driver.$('android=new UiSelector().resourceId("com.samsung.android.messaging:id/send_button_icon")');
      await sendBtn.waitForDisplayed({ timeout: 10000 });
      await sendBtn.click();
      await ctx.driver.pause(5000);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(3000);

      // 기대결과 1: 문자 인증 실패 팝업 노출되어야 함
      const failPopup = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tv_loca_message")');
      await failPopup.waitForDisplayed({ timeout: 10000 });
      failPopupShown = await failPopup.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(failPopupShown, 'MO 인증 문자 수정 발송 후 인증 실패 팝업이 노출되지 않음');
  });
});
