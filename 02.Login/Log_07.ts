import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { enterCardPw } from '../00.Common/common.js';
import { getUserInfo } from '../user-input.js';

const { cardno, expiry, cvc, cardpw } = await getUserInfo();

describe('인증 > 내 명의 휴대폰이 아니라면 > 카드 정보 입력 > 휴대폰 인증 화면 노출', () => {
  // Log_06 종료 상태(카드 인증 화면)에서 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_07', { noReset: true });

  test('Log_07-1. 인증 > 내 명의 휴대폰이 아니라면 > 카드 정보 입력 > 휴대폰 인증 화면 노출', async (t) => {
    let phoneAuthShown = false;
    try {
      // 선행 조건: Log_06 종료 후 카드 인증 화면 노출 상태

      // 1. 카드번호 입력 — 화면 진입 시 커스텀 키패드 자동 노출, 클릭 없이 description 셀렉터로 입력
      const cardNumberField = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tv_card_auth_full_card_number")');
      await cardNumberField.waitForDisplayed({ timeout: 10000 });
      await ctx.driver.pause(500);
      try {
        for (const digit of cardno) {
          const key = ctx.driver.$(`android=new UiSelector().description("${digit}")`);
          await key.waitForExist({ timeout: 5000 });
          await key.click();
          await ctx.driver.pause(200);
        }
      } catch {
        // 마지막 카드번호 자리 입력 후 유효기간 필드로 자동 전환 시 instrumentation 크래시 — 정상 동작
      }
      await ctx.driver.pause(800);

      // 2. 유효기간 입력 — MM / YY 별도 필드
      //    click()이 instrumentation 재기동 중 crash 날 수 있으므로 .catch(()=>{})로 처리
      //    crash = 포커스 등록은 됐으므로 800ms 대기 후 setValue 진행
      const expiryMM = expiry.slice(0, 2);
      const expiryYY = expiry.slice(2, 4);
      const expiryMonthField = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/et_card_auth_full_expiry_date_month")');
      await expiryMonthField.waitForDisplayed({ timeout: 10000 });
      await expiryMonthField.click().catch(() => {});
      await ctx.driver.pause(800);
      await expiryMonthField.setValue(expiryMM);
      await ctx.driver.pause(300);
      const expiryYearField = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/et_card_auth_full_expiry_date_year")');
      await expiryYearField.waitForDisplayed({ timeout: 10000 });
      await expiryYearField.click().catch(() => {});
      await ctx.driver.pause(800);
      await expiryYearField.setValue(expiryYY);
      await ctx.driver.pause(500);

      // 3. CVC 입력 — 유효기간 완료 시 CVC 보안 키패드 자동 노출, 클릭 없이 바로 입력
      try {
        for (const digit of cvc) {
          const key = ctx.driver.$(`android=new UiSelector().description("${digit}")`);
          await key.waitForDisplayed({ timeout: 7000 });
          await key.click();
          await ctx.driver.pause(200);
        }
      } catch {
        // 마지막 CVC 자리 입력 후 다음 필드 전환으로 instrumentation 크래시 — 정상 동작
      }
      await ctx.driver.pause(800);

      // 4. 카드 비밀번호 입력
      const cardPwField = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/ll_card_auth_full_card_password")');
      await cardPwField.waitForDisplayed({ timeout: 10000 });
      await cardPwField.click().catch(() => {});
      await ctx.driver.pause(800);
      await enterCardPw(ctx.driver, cardpw);
      await ctx.driver.pause(1000);

      // 기대결과: 휴대폰 인증 화면(다음 버튼) 노출되어야 함
      const phoneAuthNextBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_appcard_entry_cert_bottom_auth")');
      await phoneAuthNextBtn.waitForDisplayed({ timeout: 15000 });
      phoneAuthShown = await phoneAuthNextBtn.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(phoneAuthShown, '카드 정보 입력 완료 후 휴대폰 인증 화면이 노출되지 않음');
  });
});
