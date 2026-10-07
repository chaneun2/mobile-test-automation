import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMobilePhoneAuth, enterSimplePin } from '../00.Common/common.js';

// 선행조건: 자동로그인 OFF 상태 (앱 실행 시 간편번호 로그인 화면이 바로 뜨는 상태)
const { name: userName, birth: userBirth, jumin, mobile, pw: simplePin } = await getUserInfo();
const newPin = '131313'; // 재설정할 간편번호 (고정값)

function randomWrongPin(): string {
  let pin: string;
  do {
    pin = Array.from({ length: 6 }, () => Math.floor(Math.random() * 10)).join('');
  } while (pin === simplePin);
  return pin;
}

// noReset: true → 두 테스트가 앱 재시작 없이 상태를 이어받음
describe('Log_16~17. 로그인 > 로그인(간편번호) > 간편번호 재설정', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_26', { noReset: true });

  test('Log_26-1. 간편번호 오입력 5회 후 [간편번호 재설정] 탭 시 본인인증 페이지 노출', async (t) => {
    let actual = '';
    try {
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 간편번호 오입력 5회 (매번 랜덤 6자리)
      for (let i = 0; i < 5; i++) {
        const wrongPin = randomWrongPin();
        for (const digit of wrongPin) {
          const key = ctx.driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
          await key.waitForDisplayed({ timeout: 5000 });
          await key.click();
        }
        await ctx.driver.pause(1000);
        // 오류 확인 팝업 처리
        try {
          const okBtn = ctx.driver.$('android=new UiSelector().text("확인")');
          await okBtn.waitForDisplayed({ timeout: 2000 });
          await okBtn.click();
        } catch {}
      }

      // 간편번호 재설정 팝업 문구 확인
      const resetPopup = ctx.driver.$('id=com.lcacApp:id/tv_loca_message');
      await resetPopup.waitForDisplayed({ timeout: 10000 });
      actual = await resetPopup.getText();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }

    const expected = '간편번호를 연속 5회 잘못 입력으로\n이용할 수 없습니다.\n 본인인증 후 간편번호를 \n재설정해 주세요.';
    assert.strictEqual(actual, expected, `문구 불일치 → actual: "${actual}"`);
  });

  test('Log_17-1. 간편번호 재설정 완료 후 간편번호 재설정됨', async (t) => {
    try {
      // Log_26-1 종료 상태(간편번호 재설정 팝업)에서 이어서 진행, 앱 재시작 없음
      const resetBtn = ctx.driver.$('id=com.lcacApp:id/bt_loca_confirm');
      await resetBtn.waitForDisplayed({ timeout: 5000 });
      await resetBtn.click();

      // 본인 인증(휴대폰 인증) 완료 → 바로 간편번호 설정 화면으로 진입 (OTP 입력 단계 없음)
      await doMobilePhoneAuth(ctx.driver, { name: userName, birth: userBirth, jumin, mobile });

      // 간편번호 재설정 2회 입력
      await enterSimplePin(ctx.driver, newPin);

      // 재설정 완료 확인 ("간편번호가 설정되었습니다." 또는 로그인 페이지)
      const completePage = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호가 설정되었습니다")]');
      await completePage.waitForDisplayed({ timeout: 10000 });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });
});
