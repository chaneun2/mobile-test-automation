import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('로그인 > 전체메뉴 로그아웃 후 자동로그인 OFF 확인', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_23', { noReset: true });

  test('Log_23-1. 로그인 > 전체메뉴 로그아웃 후 자동로그인 OFF 확인', async (t) => {
    let autoLoginOffShown = false;
    try {
      // 1. 앱 재실행
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(3000);

      // 홈 화면 대기
      const homeScreen = ctx.driver.$('id=com.lcacApp:id/vp_main');
      await homeScreen.waitForDisplayed({ timeout: 15000 });

      // 2. 전체메뉴 버튼 클릭
      const menuBtn = ctx.driver.$('android=new UiSelector().className("android.view.View").instance(7)');
      await menuBtn.waitForDisplayed({ timeout: 10000 });
      await menuBtn.click();
      await ctx.driver.pause(1500);

      // 3. 화면 가장 하단으로 스크롤 → 로그아웃 버튼 노출 후 클릭
      const logoutBtn = ctx.driver.$('android=new UiScrollable(new UiSelector().scrollable(true)).scrollIntoView(new UiSelector().description("로그아웃"))');
      await logoutBtn.waitForExist({ timeout: 15000 });
      await ctx.driver.pause(500);
      await logoutBtn.click();
      await ctx.driver.pause(1000);

      // 로그아웃 확인 팝업이 있으면 확인 버튼 클릭
      const confirmBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
      if (await confirmBtn.isExisting().catch(() => false)) {
        await confirmBtn.click();
        await ctx.driver.pause(2000);
      }

      // 기대결과: 자동로그인 OFF 상태로 노출되어야 함
      const autoLoginOff = ctx.driver.$('android=new UiSelector().text("OFF")');
      await autoLoginOff.waitForDisplayed({ timeout: 10000 });
      autoLoginOffShown = await autoLoginOff.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(autoLoginOffShown, '로그아웃 후 자동로그인 OFF 상태가 노출되지 않음');
  });
});
