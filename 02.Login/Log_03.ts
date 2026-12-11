import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

import { getUserInfo } from '../user-input.js';

const { pw: simplePin } = await getUserInfo();

describe('인증 > 내 명의 인증 > 간편번호 설정', () => {
  // Log_02 종료 상태(간편번호 설정 페이지)에서 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_03', { noReset: true });

  test('Log_03-1. 인증 > 내 명의 인증 > 간편번호 설정', async (t) => {
    let biometricShown = false;
    try {
      // 선행 조건: 앱 최초 실행 상태 > 휴대폰 인증 완료 > MO 인증 완료 > 카드 비밀번호 입력 완료
      // (Log_02 종료 후 간편번호 설정 페이지 진입 상태)

      // 2. 카드 비밀번호 4자리 입력 > 간편번호 설정 2회(자동로그인 ON 또는 OFF)
      // 카드 비밀번호 서버 처리 후 PIN 키패드 렌더링까지 대기
      // PIN 설정 키패드는 ImageView가 아닐 수 있으므로 클래스 무관 description() 셀렉터 사용
      const firstKey = ctx.driver.$('android=new UiSelector().description("1")');
      await firstKey.waitForDisplayed({ timeout: 20000 });

      // 간편번호 2회 입력 (신규 설정)
      for (let round = 0; round < 2; round++) {
        for (const digit of simplePin) {
          const key = ctx.driver.$(`android=new UiSelector().description("${digit}")`);
          await key.waitForDisplayed({ timeout: 10000 });
          await key.click();
        }
        if (round === 0) await ctx.driver.pause(1000);
      }

      // 기대결과: 지문등록 페이지 노출되어야 함
      const biometricDialog = ctx.driver.$('android=new UiSelector().resourceId("com.samsung.android.biometrics.app.setting:id/id_prompt_dialog")');
      await biometricDialog.waitForDisplayed({ timeout: 15000 });
      biometricShown = await biometricDialog.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(biometricShown, '간편번호 설정 2회 입력 후 지문등록 페이지가 노출되지 않음');
  });
});
