import { test, describe } from 'node:test';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMoAuthSend, enterSimplePin, skipBiometricPopup } from '../00.Common/common.js';

const { name: userName, birth: userBirth, sex, cardpw, pw: simplePin, mobile, cardno, expiry, cvc } = await getUserInfo();

async function doCardAuthFlow(driver: any) {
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

  // 계좌 인증 완료 TODO: 계좌 인증 UI 확인 필요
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
}

describe('Log_08. 인증 > 내 명의 휴대폰이 아니라면 > 생체 등록', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_08');

  test('Log_08-1. 생체 등록 후 관심사 수집 페이지 노출', async (t) => {
    try {
      await doCardAuthFlow(ctx.driver);

      const interestPage = ctx.driver.$('//android.widget.TextView[contains(@text,"관심사")]');
      await interestPage.waitForDisplayed({ timeout: 10000 });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });
});
