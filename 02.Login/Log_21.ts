import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('간편번호 연속 오입력(5회) > 간편번호 재설정 얼럿 노출 점검', () => {
  // Log_20 종료 상태(1회 오입력 후 오류 얼럿 노출)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_21', { noReset: true });

  test('Log_21-1. 오류 얼럿 확인 → 오입력 반복(4회) → 간편번호 재설정 얼럿 노출', async (t) => {
    let resetAlertShown = false;
    try {
      // Log_20에서 1회 오입력 완료, 오류 얼럿 노출 상태
      // 2~5회차: 확인 버튼 클릭 → 111111 재입력 반복
      for (let i = 0; i < 4; i++) {
        // 오류 얼럿 확인 버튼 클릭
        const confirmBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
        await confirmBtn.waitForDisplayed({ timeout: 10000 });
        await confirmBtn.click();
        await ctx.driver.pause(3000);

        // 잘못된 간편번호 입력: 111111
        for (const digit of '111111') {
          const key = ctx.driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
          await key.waitForDisplayed({ timeout: 5000 });
          await key.click();
        }
        await ctx.driver.pause(3000);
      }

      // 5회 오입력 후 간편번호 재설정 얼럿 확인 버튼 노출 확인
      const resetConfirmBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
      await resetConfirmBtn.waitForDisplayed({ timeout: 10000 });
      resetAlertShown = await resetConfirmBtn.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(resetAlertShown, '5회 오입력 후 간편번호 재설정 얼럿이 노출되지 않음');
  });
});
