import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('홈 화면 > 전체메뉴 > 로카페이 > 본인인증 화면 노출 점검', () => {
  // Log_12 종료 상태(아이디 로그인 완료, 홈 화면)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_13', { noReset: true });

  test('Log_13-1. 홈 화면 전체메뉴 진입 > 로카페이 버튼 클릭 > 본인인증 화면 노출', async (t) => {
    let authPageShown = false;
    try {

      // 상단 로카페이 버튼 클릭
      const locaPayBtn = ctx.driver.$('//androidx.compose.ui.platform.ComposeView[@resource-id="com.lcacApp:id/cv_main_header"]/android.view.View/android.view.View/android.view.View[3]');
      await locaPayBtn.waitForDisplayed({ timeout: 7000 });
      await locaPayBtn.click();

      // 본인인증 화면 노출 확인 ("모바일 교통 이용하기" 버튼 또는 "본인인증" 텍스트 노출 시 pass)
      const mobileTransportBtn = ctx.driver.$('//android.widget.TextView[contains(@text,"모바일 교통 이용하기")]');
      const authTitleEl = ctx.driver.$('//android.widget.TextView[contains(@text,"본인인증")]');
      await ctx.driver.pause(1000);
      authPageShown =
        (await mobileTransportBtn.isExisting() && await mobileTransportBtn.isDisplayed()) ||
        (await authTitleEl.isExisting() && await authTitleEl.isDisplayed());
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(authPageShown, '로카페이 버튼 클릭 후 본인인증 화면 또는 모바일 교통 이용하기 화면이 노출되지 않음');
  });
});
