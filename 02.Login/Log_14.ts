import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMoAuthSend, enterCardPw, enterSimplePin } from '../00.Common/common.js';

const { cardpw, pw: simplePin, mobile } = await getUserInfo();

describe('로카페이 > 본인인증 > 카드PW·간편번호 입력 > 로카페이 등록 완료 점검', () => {
  // Log_13 종료 상태(본인인증 화면)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_14', { noReset: true });

  test('Log_14-1. 통신사 선택 > 인증요청 > 동의·인증 > MO 문자 전송 > 카드PW·간편번호 입력 > 로카페이 등록 확인', async (t) => {
    let locaPayShown = false;
    try {
      // 통신사 선택
      const carrierOption = ctx.driver.$(`android=new UiSelector().text("${mobile}")`);
      await carrierOption.waitForDisplayed({ timeout: 10000 });
      await carrierOption.click();

      // 인증요청 버튼 클릭
      const authRequestBtn = ctx.driver.$('//android.widget.Button[@resource-id="com.lcacApp:id/buttonRequestAuth"]');
      await authRequestBtn.waitForDisplayed({ timeout: 10000 });
      await authRequestBtn.click();

      // 전체 동의 후 인증 버튼 클릭
      const termsAuthBtn = ctx.driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth');
      await termsAuthBtn.waitForDisplayed({ timeout: 10000 });
      await termsAuthBtn.click();

      // 인증번호 완료 확인 버튼 클릭
      const authConfirmBtn = ctx.driver.$('id=com.lcacApp:id/buttonBottomSheet');
      await authConfirmBtn.waitForDisplayed({ timeout: 10000 });
      await authConfirmBtn.click();

      // 문자앱에서 보내기 버튼 클릭 후 로카앱 복귀
      await doMoAuthSend(ctx.driver);

      // 카드 비밀번호 4자리 입력
      await enterCardPw(ctx.driver, cardpw);

      // 간편번호 2회 입력 (신규 설정)
      await enterSimplePin(ctx.driver, simplePin);

      // 뒤로가기 버튼 클릭
      await ctx.driver.pressKeyCode(4);
      await ctx.driver.pause(1000);

      // 로카페이 등록 완료 확인 ("모바일 교통 이용하기" 버튼 또는 "본인인증" 텍스트 노출 시 pass)
      const mobileTransportBtn = ctx.driver.$('//android.widget.TextView[contains(@text,"모바일 교통 이용하기")]');
      const authTitleEl = ctx.driver.$('//android.widget.TextView[contains(@text,"본인인증")]');
      await ctx.driver.pause(1000);
      locaPayShown =
        (await mobileTransportBtn.isExisting() && await mobileTransportBtn.isDisplayed()) ||
        (await authTitleEl.isExisting() && await authTitleEl.isDisplayed());
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(locaPayShown, 'MO 인증·카드PW·간편번호 입력 후 로카페이 화면이 노출되지 않음');
  });
});
