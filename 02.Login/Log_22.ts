import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('간편번호 재설정 얼럿 확인 > 간편번호 설정 화면 노출 점검', () => {
  // Log_21 종료 상태(간편번호 재설정 얼럿 노출)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_22', { noReset: true });

  test('Log_22-1. 재설정 얼럿 확인 버튼 클릭 > 간편번호 설정 화면 노출', async (t) => {
    let setupScreenShown = false;
    try {
      // 간편번호 재설정 얼럿 확인 버튼 클릭
      const confirmBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
      await confirmBtn.waitForDisplayed({ timeout: 10000 });
      await confirmBtn.click();
      await ctx.driver.pause(1000);

      // 간편번호 설정 화면 타이틀 노출 확인
      const setupTitle = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tvAllTopTitle")');
      await setupTitle.waitForDisplayed({ timeout: 10000 });
      setupScreenShown = await setupTitle.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(setupScreenShown, '재설정 얼럿 확인 후 간편번호 설정 화면이 노출되지 않음');
  });
});
