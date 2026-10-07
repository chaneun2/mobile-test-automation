import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
describe('설정 > 앱 등록계정 초기화 > 얼럿 팝업 노출 점검', () => {
  // Log_08 종료 상태(자동로그인 ON, 홈 화면)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_09', { noReset: true });

  test('Log_09-1. 앱 재실행 후 설정 > 앱 등록계정 초기화 선택 시 얼럿 팝업 노출', async (t) => {
    let alertPopupShown = false;
    try {
      // 앱 재실행 — 자동로그인 ON 상태이므로 홈 화면으로 바로 진입
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 홈 화면 우상단 전체메뉴(햄버거) 버튼 클릭 (미발견 시 좌표 클릭으로 대체)
      try {
        const menuBtn = ctx.driver.$('android=new UiSelector().className("android.view.View").instance(6)');
        await menuBtn.waitForDisplayed({ timeout: 10000 });
        await menuBtn.click();
      } catch {
        await ctx.driver.action('pointer', { parameters: { pointerType: 'touch' } })
          .move({ duration: 0, x: 1007, y: 170 }).down({ button: 0 }).pause(50).up({ button: 0 }).perform();
      }

      // 전체메뉴에서 "설정" 버튼 직접 클릭 (미발견 시 좌표 클릭으로 대체)
      try {
        const settingMenu = ctx.driver.$('//android.widget.TextView[@text="설정"]');
        await settingMenu.waitForDisplayed({ timeout: 5000 });
        await settingMenu.click();
      } catch {
        await ctx.driver.action('pointer', { parameters: { pointerType: 'touch' } })
          .move({ duration: 0, x: 1002, y: 164 }).down({ button: 0 }).pause(50).up({ button: 0 }).perform();
      }

      // 설정 화면 최하단까지 스크롤
      await ctx.driver.$('android=new UiScrollable(new UiSelector().scrollable(true)).scrollToEnd(10)').waitForExist({ timeout: 10000 });
      await ctx.driver.pause(500);

      // '앱 등록계정 초기화' 텍스트 버튼 클릭
      const resetMenu = ctx.driver.$('id=com.lcacApp:id/tv_setting_accound_reset');
      await resetMenu.waitForDisplayed({ timeout: 5000 });
      await resetMenu.click();

      // 얼럿 팝업(안내 다이얼로그) 메시지 노출 확인
      const alertMessage = ctx.driver.$('id=com.lcacApp:id/tv_loca_message');
      await alertMessage.waitForDisplayed({ timeout: 10000 });
      alertPopupShown = await alertMessage.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(alertPopupShown, '앱 등록계정 초기화 선택 후 얼럿 팝업이 노출되지 않음');
  });
});
