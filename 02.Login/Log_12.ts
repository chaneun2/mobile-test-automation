import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { enterSecureKeypadText } from '../00.Common/common.js';

const { userid, userpw: testPassword } = await getUserInfo();

describe('시작하기 > 아이디 로그인 > 홈 화면 진입 점검', () => {
  // Log_11 종료 상태(앱 등록계정 초기화 완료)에서 앱 재실행 후 아이디 로그인
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_12', { noReset: true });

  test('Log_12-1. 앱 재실행 > 아이디 로그인 > 아이디/비밀번호 입력 > 홈 화면 노출', async (t) => {
    let homePageShown = false;
    try {
      // 앱 재실행
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 위치 권한 등 팝업 처리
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

      // 홈 화면 노출 확인 (하단 네비게이션 첫 번째 버튼 clickable=true 이면 pass)
      const homeNavBtn = ctx.driver.$('//androidx.compose.ui.platform.ComposeView[@resource-id="com.lcacApp:id/main_footer"]/android.view.View/android.view.View[1]');
      await homeNavBtn.waitForDisplayed({ timeout: 15000 });
      homePageShown = (await homeNavBtn.getAttribute('clickable')) === 'true';
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(homePageShown, '아이디 로그인 후 홈 화면이 노출되지 않음');
  });
});
