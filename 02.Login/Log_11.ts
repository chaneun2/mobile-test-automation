import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('설정 > 앱 등록계정 초기화 > 최종 초기화 버튼 클릭 > 초기화 화면 노출 점검', () => {
  // Log_10 종료 상태(초기화 버튼 노출 화면)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_11', { noReset: true });

  test('Log_11-1. 최종 초기화 버튼 클릭 후 초기화 완료(앱 초기) 화면 노출', async (t) => {
    let resetDoneShown = false;
    try {
      // 최종 초기화 버튼 클릭
      const resetBtn = ctx.driver.$('//android.widget.Button[@resource-id="com.lcacApp:id/bt_setting_account_reset"]');
      await resetBtn.waitForDisplayed({ timeout: 5000 });
      await resetBtn.click();

      // 초기화 완료 화면 노출 확인 ("초기화" 텍스트 노출 여부로 판단)
      const resetDoneText = ctx.driver.$('//android.widget.TextView[contains(@text,"초기화")]');
      await resetDoneText.waitForDisplayed({ timeout: 10000 });
      resetDoneShown = await resetDoneText.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(resetDoneShown, '최종 초기화 버튼 클릭 후 초기화 완료 화면이 노출되지 않음');
  });
});
