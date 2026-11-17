import { test, describe } from 'node:test';
import { useDriver } from '../base.js';

describe('생체인증 팝업 > 취소 버튼 클릭 점검', () => {
  // Log_17 종료 상태(생체인증 팝업 노출)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_18', { noReset: true });

  test('Log_18-1. 생체인증 팝업 취소 버튼 노출 및 클릭', async (t) => {
    try {
      const cancelBtn = ctx.driver.$('android=new UiSelector().resourceId("com.samsung.android.biometrics.app.setting:id/button_negative")');
      await cancelBtn.waitForDisplayed({ timeout: 10000 });
      await cancelBtn.click();
      await ctx.driver.pause(1000);

      // 체크박스 > 다음 > 확인 (앱 리뉴얼 후 추가된 화면)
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

      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });
});
