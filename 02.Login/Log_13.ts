import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('인증 > 아이디 비밀번호 설정 > SMS 인증번호 오토필 > 비밀번호 입력 화면 노출', () => {
  // Log_12 종료 상태(SMS 인증번호 입력 필드 노출)에서 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_13', { noReset: true });

  test('Log_13-1. 인증 > 아이디 비밀번호 설정 > SMS 인증번호 오토필 > 비밀번호 입력 화면 노출', async (t) => {
    let pwScreenShown = false;
    try {
      // 선행 조건: Log_12 종료 후 SMS 인증번호 입력 필드 노출 상태
      // SMS 인증번호가 오토필로 자동 입력되어 화면이 자동 전환됨

      // 기대결과: 오토필 완료 후 비밀번호 입력 화면 노출되어야 함 (최대 60초 대기)
      const pwScreenTitle = ctx.driver.$('//android.widget.TextView[contains(@text,"비밀번호")]');
      await pwScreenTitle.waitForDisplayed({ timeout: 60000 });
      pwScreenShown = await pwScreenTitle.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(pwScreenShown, 'SMS 인증번호 오토필 후 비밀번호 입력 화면이 노출되지 않음');
  });
});
