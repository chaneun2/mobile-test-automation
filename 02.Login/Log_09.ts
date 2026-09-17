import { test, describe } from 'node:test';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMoAuthSend, enterSimplePin, skipBiometricPopup } from '../00.Common/common.js';

const { name: userName, birth: userBirth, sex, cardpw, pw: simplePin, mobile, cardno, expiry, cvc } = await getUserInfo();

async function goToInterestPageViaCardAuth(driver: any) {
  await driver.activateApp('com.lcacApp');
  await driver.pause(2000);

  const locaBtn = driver.$('//android.widget.Button[@resource-id="com.lcacApp:id/bt_loca_confirm"]');
  if (await locaBtn.isExisting() && await locaBtn.isDisplayed()) await locaBtn.click();

  const notMyPhoneBtn = driver.$('//android.widget.TextView[contains(@text,"내 명의 휴대폰이 아니라면")]');
  await notMyPhoneBtn.waitForDisplayed({ timeout: 10000 });
  await notMyPhoneBtn.click();

  const authBtn = driver.$('android=new UiSelector().text("인증하기")');
  await authBtn.waitForDisplayed({ timeout: 10000 });
  await authBtn.click();

  const cardNoInput = driver.$('//android.widget.EditText[contains(@hint,"카드번호")]');
  await cardNoInput.waitForDisplayed({ timeout: 10000 });
  await cardNoInput.click();
  await cardNoInput.setValue(cardno);

  const expiryInput = driver.$('//android.widget.EditText[contains(@hint,"유효기간")]');
  await expiryInput.waitForDisplayed({ timeout: 5000 });
  await expiryInput.click();
  await expiryInput.setValue(expiry);

  const cvcInput = driver.$('//android.widget.EditText[contains(@hint,"CVC")]');
  await cvcInput.waitForDisplayed({ timeout: 5000 });
  await cvcInput.click();
  await cvcInput.setValue(cvc);

  for (const digit of cardpw) {
    const key = driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
    await key.waitForDisplayed({ timeout: 5000 });
    await key.click();
  }

  const nextBtn = driver.$('android=new UiSelector().text("다음")');
  await nextBtn.waitForDisplayed({ timeout: 5000 });
  await nextBtn.click();

  const requestAuthBtn = driver.$('id=com.lcacApp:id/buttonRequestAuth');
  await requestAuthBtn.waitForDisplayed({ timeout: 10000 });
  await requestAuthBtn.click();

  const termsBtn = driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth');
  await termsBtn.waitForDisplayed();
  await termsBtn.click();

  const authcheck = driver.$('id=com.lcacApp:id/buttonBottomSheet');
  await authcheck.waitForDisplayed({ timeout: 10000 });
  await authcheck.click();

  await doMoAuthSend(driver);

  const accountAuthBtn = driver.$('android=new UiSelector().text("인증완료")');
  await accountAuthBtn.waitForDisplayed({ timeout: 15000 });
  await accountAuthBtn.click();

  await enterSimplePin(driver, simplePin);
  await skipBiometricPopup(driver);

  try {
    const doneBtn = driver.$('android=new UiSelector().text("완료")');
    await doneBtn.waitForDisplayed({ timeout: 5000 });
    await doneBtn.click();
  } catch {}

  // 관심사 페이지 → 선택 후 다음 또는 X
  const interestPage = driver.$('//android.widget.TextView[contains(@text,"관심사")]');
  await interestPage.waitForDisplayed({ timeout: 10000 });

  try {
    const closeBtn = driver.$('//android.widget.ImageButton[@content-desc="닫기"]');
    await closeBtn.waitForDisplayed({ timeout: 3000 });
    await closeBtn.click();
  } catch {
    try {
      const nextBtn2 = driver.$('android=new UiSelector().text("다음")');
      await nextBtn2.waitForDisplayed({ timeout: 3000 });
      await nextBtn2.click();
    } catch {}
  }
}

describe('Log_09. 인증 > 내 명의 휴대폰이 아니라면 > 관심사 설정', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_09');

  test('Log_09-1. (타사카드 미연결) 관심사 설정 후 자산 카드연결 페이지 노출', async (t) => {
    try {
      await goToInterestPageViaCardAuth(ctx.driver);

      const cardConnectPage = ctx.driver.$('//android.widget.TextView[contains(@text,"카드 연결")]');
      await cardConnectPage.waitForDisplayed({ timeout: 10000 });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('Log_09-2. (타사카드 연결) 관심사 설정 후 홈 페이지 노출', async (t) => {
    try {
      await goToInterestPageViaCardAuth(ctx.driver);

      const homePage = ctx.driver.$('//android.widget.TextView[contains(@text,"홈")]');
      await homePage.waitForDisplayed({ timeout: 10000 });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });
});
