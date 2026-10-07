import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';

const { pw: simplePin } = await getUserInfo();

describe('설정 > 앱 등록계정 초기화 > 간편번호 입력 > 초기화 화면 노출 점검', () => {
  // Log_09 종료 상태(앱 등록계정 초기화 얼럿 팝업 열림)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_10', { noReset: true });

  test('Log_10-1. 얼럿 팝업 확인 클릭 > 간편번호 입력 > 초기화 화면 노출', async (t) => {
    let resetScreenShown = false;
    try {
      // 얼럿 팝업 확인 버튼 클릭
      const confirmBtn = ctx.driver.$('id=com.lcacApp:id/bt_loca_confirm');
      await confirmBtn.waitForDisplayed({ timeout: 5000 });
      await confirmBtn.click();

      // 간편번호 입력
      for (const digit of simplePin) {
        const key = ctx.driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
        await key.waitForDisplayed({ timeout: 5000 });
        await key.click();
      }

      // 간편번호 입력 완료 후 초기화 화면 노출 확인 ("초기화" 버튼 노출)
      const resetBtn = ctx.driver.$('id=com.lcacApp:id/bt_setting_account_reset');
      await resetBtn.waitForDisplayed({ timeout: 5000 });
      resetScreenShown = await resetBtn.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(resetScreenShown, '간편번호 입력 후 초기화 화면이 노출되지 않음');
  });
});
