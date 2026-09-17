import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMoAuthStart, doMoAuthSend, enterCardPw } from '../00.Common/common.js';

const { name: userName, birth: userBirth, sex, cardpw, pw: simplePin, mobile } = await getUserInfo();

describe('Log_02. 인증 > 내 명의 인증 > 카드 비밀번호 입력', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_02');

  test('Log_02-1. 카드 비밀번호 4자리 입력 후 간편번호 설정 페이지 노출', async (t) => {
    let pageText = '';
    try {
      await doMoAuthStart(ctx.driver, { name: userName, birth: userBirth, sex, mobile });
      await doMoAuthSend(ctx.driver);
      await enterCardPw(ctx.driver, cardpw);

      const simplePinPage = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호")]');
      await simplePinPage.waitForDisplayed({ timeout: 10000 });
      pageText = await simplePinPage.getText();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    // assert: 카드PW 4자리 입력 완료 후 "간편번호" 포함 텍스트가 화면에 노출됐는지
    assert.ok(pageText.includes('간편번호'), `간편번호 설정 페이지 타이틀 불일치. actual: "${pageText}"`);
  });
});
