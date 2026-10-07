import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('앱 재시작 > 닫기 버튼 클릭 > 앱카드 인증 버튼 클릭 점검', () => {
  // Log_13 종료 상태에서 앱 재시작 후 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_14', { noReset: true });

  test('Log_14-1. 앱 재시작 > 닫기(ib_all_top_close) 클릭 > 앱카드 인증(iv_review_in_appcard) 클릭', async (t) => {
    let appcardBtnClicked = false;
    try {
      // 앱 재시작
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 닫기 버튼 클릭
      const closeBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/ib_all_top_close")');
      await closeBtn.waitForDisplayed({ timeout: 10000 });
      await closeBtn.click();
      await ctx.driver.pause(1000);

      // 앱카드 인증 버튼 클릭
      const appcardBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/iv_review_in_appcard")');
      await appcardBtn.waitForDisplayed({ timeout: 10000 });
      await appcardBtn.click();
      appcardBtnClicked = true;
      await ctx.driver.pause(1000);
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(appcardBtnClicked, '앱카드 인증 버튼 클릭에 실패함');
  });
});
