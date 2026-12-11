import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('아이디 비밀번호 설정 > 비밀번호 입력 > 확인 버튼 활성화', () => {
  // Log_13 종료 상태(비밀번호 입력 페이지)에서 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_14', { noReset: true });

  test('Log_14-1. 아이디 비밀번호 설정 > 비밀번호 입력 > 확인 버튼 활성화', async (t) => {
    let confirmBtnActive = false;
    try {
      // 선행 조건: Log_13 종료 후 비밀번호 입력 페이지 진입 상태

      // 1. 변경 비밀번호 입력란에 'test' 입력
      //    tv_ 커스텀 뷰는 IME 등록이 없어 mobile:type 미동작 → pressKeyCode로 직접 주입
      //    t=48, e=33, s=47, t=48
      const pwInput = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tv_id_password_input_change_password")');
      await pwInput.waitForDisplayed({ timeout: 10000 });
      await pwInput.click();
      await ctx.driver.pause(800);
      for (const code of [48, 33, 47, 48]) {
        await ctx.driver.pressKeyCode(code);
        await ctx.driver.pause(80);
      }
      await ctx.driver.pause(300);

      // 2. 비밀번호 확인 입력란에 'test' 입력 후 엔터
      const pwConfirmInput = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tv_id_password_input_change_password_confirm")');
      await pwConfirmInput.waitForDisplayed({ timeout: 10000 });
      await pwConfirmInput.click();
      await ctx.driver.pause(800);
      for (const code of [48, 33, 47, 48]) {
        await ctx.driver.pressKeyCode(code);
        await ctx.driver.pause(80);
      }
      await ctx.driver.pressKeyCode(66); // Enter
      await ctx.driver.pause(500);

      // 기대결과: 확인 버튼이 활성화 상태로 노출되어야 함
      const confirmBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_id_password_input_confirm")');
      await confirmBtn.waitForDisplayed({ timeout: 10000 });
      confirmBtnActive = (await confirmBtn.isEnabled()) && (await confirmBtn.isDisplayed());
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(confirmBtnActive, '비밀번호 입력 완료 후 확인 버튼이 활성화되어 노출되지 않음');
  });
});
