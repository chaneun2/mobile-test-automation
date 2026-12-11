import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('인증 > 내 명의 휴대폰이 아니라면 > 카드 인증 화면 노출', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_06', { noReset: true });

  test('Log_06-1. 인증 > 내 명의 휴대폰이 아니라면 > 카드 인증 화면 노출', async (t) => {
    let cardAuthShown = false;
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

      // 1. 본인인증 페이지 > '내 명의 휴대폰이 아니라면' 탭
      const cardAuthBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/textButtonCardAuth")');
      await cardAuthBtn.waitForDisplayed({ timeout: 10000 });
      await cardAuthBtn.click();
      await ctx.driver.pause(1000);

      // 2. 로카페이 등록 안내 페이지 > [인증하기] 버튼 탭
      const authBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_auth_button")');
      await authBtn.waitForDisplayed({ timeout: 10000 });
      await authBtn.click();
      await ctx.driver.pause(1000);

      // 기대결과: 카드 인증 화면(카드번호 입력란) 노출되어야 함
      const cardNumberField = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tv_card_auth_full_card_number")');
      await cardNumberField.waitForDisplayed({ timeout: 10000 });
      cardAuthShown = await cardNumberField.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(cardAuthShown, '인증하기 버튼 탭 후 카드 인증 화면이 노출되지 않음');
  });
});
