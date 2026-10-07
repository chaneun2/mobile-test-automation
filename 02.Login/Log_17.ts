import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { enterCardPw } from '../00.Common/common.js';

const { cardno, expiry, cvc, cardpw } = await getUserInfo();

describe('카드번호 입력 화면 > 카드 정보 입력 > 휴대폰 인증 화면 노출 점검', () => {
  // Log_16 종료 상태(카드번호 입력 화면)에서 앱 재시작 없이 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_17', { noReset: true });

  test('Log_17-1. 카드번호/유효기간/CVC/카드비밀번호 입력 > 휴대폰 인증 화면 노출', async (t) => {
    let phoneAuthShown = false;
    try {
      // 카드번호 입력
      const cardnoField = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tv_card_auth_full_card_number")');
      await cardnoField.waitForDisplayed({ timeout: 10000 });
      await cardnoField.click();
      await ctx.driver.pause(500);
      await enterCardPw(ctx.driver, cardno);
      // 카드번호 입력 완료 후 유효기간 필드 자동 포커스 대기 (클릭 시 키패드 사라짐)
      await ctx.driver.pause(1000);

      // 유효기간 입력 (자동 포커스 이동 상태에서 바로 입력)
      await enterCardPw(ctx.driver, expiry);

      // CVC 입력 (유효기간 입력 완료 후 자동 포커스 이동)
      await ctx.driver.pause(1000);
      await enterCardPw(ctx.driver, cvc);

      // 카드 비밀번호 입력 (CVC 입력 완료 후 자동 포커스 이동)
      await ctx.driver.pause(1000);
      await enterCardPw(ctx.driver, cardpw);

      // 휴대폰 인증 화면 노출 확인
      const phoneAuthTitle = ctx.driver.$('//android.widget.TextView[contains(@text,"휴대폰 인증")]');
      await phoneAuthTitle.waitForDisplayed({ timeout: 10000 });
      phoneAuthShown = await phoneAuthTitle.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(phoneAuthShown, '카드 정보 입력 후 휴대폰 인증 화면이 노출되지 않음');
  });
});
