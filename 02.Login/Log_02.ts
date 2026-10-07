import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';

const { name: userName, birth: userBirth, sex, mobile } = await getUserInfo();

describe('시작하기 > 사용자 정보 입력 > 통신사 선택 점검', () => {
  // Log_01 종료 상태(이름 입력 화면)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_02', { noReset: true });

  test('Log_02-1. 이름·생년월일·성별 입력 및 통신사 선택 후 인증요청 버튼 노출', async (t) => {
    let authBtnShown = false;
    try {
      // 이름 입력
      const nameInput = ctx.driver.$('id=com.lcacApp:id/editTextName');
      await nameInput.waitForDisplayed({ timeout: 10000 });
      await nameInput.click();
      await nameInput.setValue(userName);

      // 키보드 "확인" 버튼으로 이름 입력 완료
      const confirmBtn = ctx.driver.$('android=new UiSelector().text("확인")');
      await confirmBtn.waitForDisplayed();
      await confirmBtn.click();

      // 주민등록번호 앞 6자리(생년월일) 입력
      const birthInput = ctx.driver.$('id=com.lcacApp:id/editTextBirth');
      await birthInput.waitForDisplayed();
      await birthInput.click();
      await birthInput.setValue(userBirth);

      // 주민등록번호 뒷자리 첫 번째(성별: 1=남, 2=여) 입력
      await ctx.driver.pressKeyCode(sex === '1' ? 8 : 9);

      // 통신사 선택 (생년월일+성별 입력 완료 시 바텀시트로 자동 노출됨)
      const carrierOption = ctx.driver.$(`android=new UiSelector().text("${mobile}")`);
      await carrierOption.waitForDisplayed({ timeout: 10000 });
      await carrierOption.click();

      // 통신사 선택 완료 후 인증요청 버튼 노출 확인
      const requestAuthBtn = ctx.driver.$('id=com.lcacApp:id/buttonRequestAuth');
      await requestAuthBtn.waitForDisplayed({ timeout: 10000 });
      authBtnShown = await requestAuthBtn.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(authBtnShown, '통신사 선택 후 인증요청 버튼이 노출되지 않음');
  });
});
