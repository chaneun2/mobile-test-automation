import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMoAuthStart, doMoAuthSend, enterCardPw } from '../00.Common/common.js';

const { name: userName, birth: userBirth, sex, mobile, cardpw } = await getUserInfo();

describe('인증 > 내 명의 인증 > 카드 비밀번호 입력', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_02', { noReset: true });

  test('Log_02-1. 인증 > 내 명의 인증 > 카드 비밀번호 입력', async (t) => {
    let pinSetupShown = false;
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

      // 1. 본인인증 페이지 > 휴대폰 인증 완료 > MO 인증 완료
      await doMoAuthStart(ctx.driver, { name: userName, birth: userBirth, sex, mobile });
      await doMoAuthSend(ctx.driver);
      await ctx.driver.pause(2000);

      // 2. 카드 비밀번호 4자리 입력
      await enterCardPw(ctx.driver, cardpw);

      // 기대결과: 간편번호 설정 페이지 노출되어야 함
      const pinSetupTitle = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호 설정")]');
      await pinSetupTitle.waitForDisplayed({ timeout: 10000 });
      pinSetupShown = await pinSetupTitle.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(pinSetupShown, '카드 비밀번호 입력 후 간편번호 설정 페이지가 노출되지 않음');
  });
});
