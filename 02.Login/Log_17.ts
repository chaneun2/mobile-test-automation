import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('로그인 > 로그인(간편번호) > 5회 오입력 후 간편번호 재설정', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_17', { noReset: true });

  test('Log_17-1. 로그인 > 로그인(간편번호) > 5회 오입력 후 간편번호 재설정', async (t) => {
    let pinSetupShown = false;
    try {
      // 1. 앱 재실행
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(3000);

      // 간편번호 로그인 키패드 노출 대기
      const firstKey = ctx.driver.$('android=new UiSelector().description("1")');
      await firstKey.waitForDisplayed({ timeout: 15000 });

      // 2. 잘못된 간편번호(111111) 5회 입력 — 매 회차 오입력 팝업 확인 버튼 클릭
      for (let i = 0; i < 5; i++) {
        for (const digit of '111111') {
          const key = ctx.driver.$(`android=new UiSelector().description("${digit}")`);
          await key.waitForExist({ timeout: 5000 });
          await key.click();
        }
        await ctx.driver.pause(1000);

        const confirmBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
        await confirmBtn.waitForDisplayed({ timeout: 10000 });
        await confirmBtn.click();
        await ctx.driver.pause(500);
      }

      // 3. 5회 오입력 완료 후 간편번호 재설정 팝업 → 재설정 확인 버튼 클릭
      const resetBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
      await resetBtn.waitForDisplayed({ timeout: 10000 });
      await resetBtn.click();
      await ctx.driver.pause(1000);

      // 기대결과: 간편번호 설정 화면 페이지 노출되어야 함 (상단 타이틀로 확인)
      const pinSetupTitle = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tvAllTopTitle")');
      await pinSetupTitle.waitForDisplayed({ timeout: 15000 });
      pinSetupShown = await pinSetupTitle.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(pinSetupShown, '간편번호 5회 오입력 후 재설정 버튼 클릭 시 간편번호 설정 화면이 노출되지 않음');
  });
});
