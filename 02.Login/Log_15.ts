import { test, describe } from 'node:test';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';

// 선행조건: 간편번호 설정된 상태
const { pw: simplePin } = await getUserInfo();

describe('Log_15. 로그인 > 지문 등록 (Android)', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_15');

  test('Log_15-1. 지문 등록 후 홈 페이지 노출', async (t) => {
    try {
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 간편번호 로그인 페이지에서 다른 로그인 방법 탭
      const otherLoginBtn = ctx.driver.$('//android.widget.TextView[contains(@text,"다른 로그인")]');
      await otherLoginBtn.waitForDisplayed({ timeout: 10000 });
      await otherLoginBtn.click();

      // 지문 탭
      const fingerprintTab = ctx.driver.$('android=new UiSelector().text("지문")');
      await fingerprintTab.waitForDisplayed({ timeout: 5000 });
      await fingerprintTab.click();

      // 지문 등록 페이지 노출
      const fingerprintPage = ctx.driver.$('//android.widget.TextView[contains(@text,"지문 등록")]');
      await fingerprintPage.waitForDisplayed({ timeout: 10000 });

      // TODO: 실제 지문 등록은 ADB fingerprint 명령어로 시뮬레이션
      // adb -s <device> -e finger_id 1
      // 지문 등록 완료 후 홈으로 이동

      const homePage = ctx.driver.$('//android.widget.TextView[contains(@text,"홈")]');
      await homePage.waitForDisplayed({ timeout: 30000 });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });
});
