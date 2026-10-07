import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { enterCardPw, enterSimplePin } from '../00.Common/common.js';

const { cardpw, pw: simplePin } = await getUserInfo();

describe('시작하기 > 카드 비밀번호·간편번호 입력 > 지문인증 팝업 취소 점검', () => {
  // Log_03 종료 상태(카드 비밀번호 키패드 화면)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_04', { noReset: true });

  test('Log_04-1. 카드 비밀번호 4자리 입력 > 간편번호 설정 > 지문인증 팝업 > 취소 버튼 클릭', async (t) => {
    let interestPageShown = false;
    try {
      // 카드 비밀번호 4자리 숫자 키패드 입력
      await enterCardPw(ctx.driver, cardpw);

      // 간편번호 2회 입력 (신규 설정)
      await enterSimplePin(ctx.driver, simplePin);

      // 삼성 생체인증 시스템 팝업 노출 확인
      const biometricTitle = ctx.driver.$('//android.widget.TextView[@text="지문으로 인증하세요."]');
      await biometricTitle.waitForDisplayed({ timeout: 10000 });

      // 지문인증 팝업 노출 확인 (팝업 텍스트 노출 여부로 판단)
      interestPageShown = await biometricTitle.isDisplayed();
      await captureSuccess(t.name);

      // 취소 버튼 클릭 (팝업 닫기)
      const cancelBtn = ctx.driver.$('id=com.samsung.android.biometrics.app.setting:id/button_cancel');
      if (await cancelBtn.isExisting()) await cancelBtn.click();
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(interestPageShown, '지문인증 팝업이 노출되지 않음');
  });
});
