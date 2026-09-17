import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMoAuthStart, doMoAuthSend } from '../00.Common/common.js';

const { name: userName, birth: userBirth, sex, cardpw, mobile } = await getUserInfo();

async function goToCardPwPage(driver: any) {
  await doMoAuthStart(driver, { name: userName, birth: userBirth, sex, mobile });
  await doMoAuthSend(driver);
  // 카드 비밀번호 입력 페이지 대기
  const firstKey = driver.$(`//android.widget.ImageView[@content-desc="${cardpw[0]}"]`);
  await firstKey.waitForDisplayed({ timeout: 10000 });
}

describe('Log_10. 인증 > 간편번호 설정 전 이탈', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_10', { noReset: true });

  test('Log_10-1. 카드 비밀번호 입력 페이지 X 버튼 탭 시 회원가입 중단 팝업 노출', async (t) => {
    let actual = '';
    try {
      await goToCardPwPage(ctx.driver);

      // 우측 상단 X 버튼 (TODO: 실제 resource-id 확인 후 수정)
      const closeBtn = ctx.driver.$('//android.widget.ImageButton[contains(@content-desc,"닫기")]');
      await closeBtn.waitForDisplayed({ timeout: 5000 });
      await closeBtn.click();

      const popup = ctx.driver.$('//android.widget.TextView[contains(@text,"중단")]');
      await popup.waitForDisplayed({ timeout: 10000 });
      actual = await popup.getText();
      console.log('[Log_10-1] actual popup text:', actual);
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }

    const expected = '회원가입을 중단하시겠어요?\n지금까지 진행한 단계는 저장되지 않아요.';
    assert.strictEqual(actual, expected, `문구 불일치 → actual: "${actual}"`);
  });

  test('Log_10-2. 중단 팝업 [계속하기] 탭 시 팝업 닫힘', async (t) => {
    let popupClosed = false;
    let keypadShown = false;
    try {
      // 10-1에서 이미 열어둔 팝업이 이어서 떠 있는 상태
      const popup = ctx.driver.$('//android.widget.TextView[contains(@text,"중단")]');

      const continueBtn = ctx.driver.$('android=new UiSelector().text("계속하기")');
      await continueBtn.waitForDisplayed({ timeout: 5000 });
      await continueBtn.click();

      // 팝업이 닫히고 카드 비밀번호 페이지로 복귀
      const keypad = ctx.driver.$(`//android.widget.ImageView[@content-desc="${cardpw[0]}"]`);
      await keypad.waitForDisplayed({ timeout: 5000 });
      keypadShown = await keypad.isDisplayed();
      popupClosed = !(await popup.isExisting());
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }

    assert.ok(popupClosed, '계속하기 클릭 후에도 중단 팝업이 남아있음');
    assert.ok(keypadShown, '계속하기 클릭 후 카드 비밀번호 입력 페이지로 복귀하지 않음');
  });

  test('Log_10-3. 중단 팝업 [중단하기] 탭 시 앱 종료', async (t) => {
    let currentApp = '';
    try {
      // 10-2에서 [계속하기]로 팝업을 닫고 카드 비밀번호 화면으로 돌아온 상태 → X버튼으로 팝업 재노출
      const closeBtn = ctx.driver.$('//android.widget.ImageButton[contains(@content-desc,"닫기")]');
      await closeBtn.waitForDisplayed({ timeout: 5000 });
      await closeBtn.click();

      const popup = ctx.driver.$('//android.widget.TextView[contains(@text,"중단")]');
      await popup.waitForDisplayed({ timeout: 10000 });

      const stopBtn = ctx.driver.$('android=new UiSelector().text("중단하기")');
      await stopBtn.waitForDisplayed({ timeout: 5000 });
      await stopBtn.click();

      await ctx.driver.pause(2000);

      // 앱이 종료되어 홈 화면이나 앱 목록으로 돌아갔는지 확인
      currentApp = await ctx.driver.getCurrentPackage(); // 포그라운드에서 벗어났는지 보는거..
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }

    assert.notStrictEqual(currentApp, 'com.lcacApp', `앱이 종료되지 않음. 현재 패키지: "${currentApp}"`);
  });
});
