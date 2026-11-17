import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';

const { pw: simplePin } = await getUserInfo();

describe('시작하기 > 자동로그인 OFF 상태 > 간편번호 입력 > 홈 화면 진입 점검', () => {
  // Log_05 종료 상태(자동로그인 OFF 변경 완료)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_06', { noReset: true });

  test('Log_06-1. 앱 재실행 후 간편번호 입력 화면 노출 > 간편번호 입력 후 홈 화면 진입', async (t) => {
    let homePageShown = false;
    try {
      // 앱 재실행 — 자동로그인 OFF 상태이므로 간편번호 로그인 화면이 노출되어야 함
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 간편번호 로그인 화면 노출 확인
      const pinLoginTitle = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호 로그인")]');
      await pinLoginTitle.waitForDisplayed({ timeout: 10000 });

      // 간편번호 입력
      for (const digit of simplePin) {
        const key = ctx.driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
        await key.waitForDisplayed({ timeout: 5000 });
        await key.click();
      }
      await ctx.driver.pause(2000);

      // 앱 알림 동의 팝업 (앱 리뉴얼 후 추가된 화면)
      const checkbox = ctx.driver.$('//android.widget.TextView[@text="전체 동의"]');
      const checkboxExists = await checkbox.waitForExist({ timeout: 5000 }).then(() => true).catch(() => false);
      if (checkboxExists) {
        await checkbox.click();
        await ctx.driver.pause(500);
        const nextBtn = ctx.driver.$('android=new UiSelector().className("android.view.View").instance(9)');
        await nextBtn.waitForDisplayed({ timeout: 5000 });
        await nextBtn.click();
        await ctx.driver.pause(500);
        const agreeBtn = ctx.driver.$('android=new UiSelector().className("android.view.View").instance(2)');
        await agreeBtn.waitForDisplayed({ timeout: 5000 });
        await agreeBtn.click();
        await ctx.driver.pause(1000);
      }

      // 간편번호 입력 완료 후 홈 화면 노출 확인
      const homeViewPager = ctx.driver.$('id=com.lcacApp:id/vp_main');
      await homeViewPager.waitForDisplayed({ timeout: 10000 });
      homePageShown = await homeViewPager.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(homePageShown, '간편번호 입력 후 홈 화면이 노출되지 않음');
  });
});
