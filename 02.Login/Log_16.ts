import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('내 명의 휴대폰이 아니라면 > 인증하기 버튼 클릭 > 카드번호 입력 화면 노출 점검', () => {
  // Log_15 종료 상태(인증하기 버튼 화면)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_16', { noReset: true });

  test('Log_16-1. 인증하기 버튼 클릭 > 카드번호 입력 화면 노출', async (t) => {
    let cardInputShown = false;
    try {
      // 인증하기 버튼 클릭
      const authBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_auth_button")');
      await authBtn.waitForDisplayed({ timeout: 10000 });
      await authBtn.click();

      // 카드번호 입력 화면 노출 확인
      const cardInputField = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tv_card_auth_full_card_number")');
      await cardInputField.waitForDisplayed({ timeout: 10000 });
      cardInputShown = await cardInputField.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(cardInputShown, '인증하기 버튼 클릭 후 카드번호 입력 화면이 노출되지 않음');
  });
});
