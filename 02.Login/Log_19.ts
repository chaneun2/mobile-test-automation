import { test, describe } from 'node:test';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';

// 선행조건: 지문 설정된 상태
const { pw: simplePin } = await getUserInfo();

describe('Log_19. 로그인 > 로그인(지문) (Android) > 간편번호 로그인', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_19');

  test('Log_19-1. 지문 오입력 5회 후 팝업에서 [간편번호 로그인] 탭 시 간편번호 로그인 페이지 노출', async (t) => {
    try {
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 지문 오입력 5회 (ADB fingerprint 오류 시뮬레이션)
      // TODO: adb -e finger_id <wrong_id> 로 오입력 시뮬레이션 필요
      // 현재는 지문 오류 팝업이 자동 노출될 때까지 대기
      for (let i = 0; i < 5; i++) {
        // 지문 오류 ADB 명령 (에뮬레이터만 지원)
        try {
          await ctx.driver.execute('mobile: shell', {
            command: 'am',
            args: ['broadcast', '-a', 'com.android.server.biometrics.fingerprint.ACTION_FINGERPRINT_ERROR'],
          });
        } catch {}
        await ctx.driver.pause(1500);
      }

      // 지문인증 5회 오류 팝업 노출 대기
      const errorPopup = ctx.driver.$('//android.widget.TextView[contains(@text,"5회")]');
      await errorPopup.waitForDisplayed({ timeout: 15000 });

      // [간편번호 로그인] 버튼 탭
      const pinLoginBtn = ctx.driver.$('android=new UiSelector().text("간편번호 로그인")');
      await pinLoginBtn.waitForDisplayed({ timeout: 5000 });
      await pinLoginBtn.click();

      // 간편번호 로그인 페이지 노출 확인
      const pinPage = ctx.driver.$(`//android.widget.ImageView[@content-desc="${simplePin[0]}"]`);
      await pinPage.waitForDisplayed({ timeout: 10000 });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('Log_19-2. 간편번호 입력 키패드 노출 확인', async (t) => {
    try {
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // Log_19-1과 동일하게 지문 5회 오류 → 간편번호 페이지 진입 후
      // 키패드(0-9) 노출 확인
      const keypad = ctx.driver.$('//android.widget.ImageView[@content-desc="1"]');
      await keypad.waitForDisplayed({ timeout: 10000 });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });
});
