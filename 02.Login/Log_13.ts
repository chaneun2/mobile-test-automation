import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('로그인 불가 얼럿 > 확인 버튼 클릭 점검', () => {
  // Log_12 종료 상태(로그인 불가 얼럿 노출)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_13', { noReset: true });

  test('Log_13-1. 로그인 불가 얼럿 확인 버튼 클릭 완료', async (t) => {
    let confirmClicked = false;
    try {
      // 로그인 불가 얼럿 확인 버튼 클릭
      const confirmBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
      await confirmBtn.waitForDisplayed({ timeout: 10000 });
      await confirmBtn.click();
      confirmClicked = true;
      await ctx.driver.pause(1000);
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(confirmClicked, '로그인 불가 얼럿 확인 버튼 클릭에 실패함');
  });
});
