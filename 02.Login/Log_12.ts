import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { enterSecureKeypadText } from '../00.Common/common.js';

const { userid, userpw: testPassword } = await getUserInfo();

describe('시작하기 > 아이디 로그인 > 로그인 불가 얼럿 노출 점검', () => {
  // Log_11 종료 상태에서 앱 재실행 후 아이디/PW 로그인 시도
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_12', { noReset: true });

  test('Log_12-1. 앱 재실행 > 아이디/비밀번호 입력 > 로그인 불가 얼럿 노출', async (t) => {
    let alertShown = false;
    try {
      // 앱 재실행
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 팝업 처리
      const locaConfirmBtn = ctx.driver.$('//android.widget.Button[@resource-id="com.lcacApp:id/bt_loca_confirm"]');
      if (await locaConfirmBtn.isExisting() && await locaConfirmBtn.isDisplayed()) {
        await locaConfirmBtn.click();
      }

      // 아이디 로그인 탭 클릭
      const idLoginTab = ctx.driver.$('id=com.lcacApp:id/textButtonGoToLogin');
      await idLoginTab.waitForDisplayed({ timeout: 10000 });
      await idLoginTab.click();

      // 아이디 입력
      const idInput = ctx.driver.$('id=com.lcacApp:id/et_id');
      await idInput.waitForDisplayed({ timeout: 10000 });
      await idInput.click();
      await idInput.setValue(userid);

      // 비밀번호 보안키패드 입력
      const pwInput = ctx.driver.$('id=com.lcacApp:id/tk_editText');
      await pwInput.waitForDisplayed({ timeout: 10000 });
      await pwInput.click();
      await enterSecureKeypadText(ctx.driver, testPassword);

      // 로그인 불가 얼럿 메시지 노출 확인
      const alertMsg = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tv_loca_message")');
      await alertMsg.waitForDisplayed({ timeout: 10000 });
      alertShown = await alertMsg.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(alertShown, '아이디/비밀번호 로그인 시 로그인 불가 얼럿이 노출되지 않음');
  });
});
