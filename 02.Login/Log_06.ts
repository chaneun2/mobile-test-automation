import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { tapMainMenu, doMoAuthSend, getLatestOtpFromNotification } from '../00.Common/common.js';

const { cardpw, pw: simplePin, cardno, expiry, cvc } = await getUserInfo();

/**
 * 선행조건: 앱 등록계정 초기화
 * PIN 로그인 → 전체메뉴 → 설정 → 앱 등록계정 초기화 → 확인 → 간편번호 입력 → 초기화 → 확인
 */
async function resetRegistration(driver: any) {
  await driver.activateApp('com.lcacApp');
  await driver.pause(2000);

  // 공지 팝업이 있으면 닫기
  try {
    const noticeClose = driver.$('//android.view.View[@content-desc="닫기"]');
    await noticeClose.waitForDisplayed({ timeout: 3000 });
    await noticeClose.click();
    await driver.pause(500);
  } catch {}

  // 자동로그인이 켜져 있으면 홈 바로 진입, 아니면 PIN 입력 후 진입
  const homeViewPager = driver.$('id=com.lcacApp:id/vp_main');
  const isHome = await homeViewPager.isDisplayed().catch(() => false);
  if (!isHome) {
    // PIN 로그인
    for (const digit of simplePin) {
      const key = driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
      await key.waitForDisplayed({ timeout: 5000 });
      await key.click();
    }
    await homeViewPager.waitForDisplayed({ timeout: 10000 });
  }

  // 전체메뉴 버튼 (헤더 ComposeView 우상단 → instance(7))
  await tapMainMenu(driver);

  const settingMenu = driver.$('//android.widget.TextView[contains(@text,"설정")]');
  await settingMenu.waitForDisplayed({ timeout: 10000 });
  await settingMenu.click();

  // 스크롤해서 '앱 등록계정 초기화' 노출 후 부모 레이아웃 클릭
  await driver.$('android=new UiScrollable(new UiSelector().scrollable(true)).scrollIntoView(new UiSelector().resourceId("com.lcacApp:id/rl_setting_accound_reset"))');
  await driver.pause(500);
  const resetMenu = driver.$('id=com.lcacApp:id/rl_setting_accound_reset');
  await resetMenu.waitForDisplayed({ timeout: 5000 });
  await resetMenu.click();

  // 안내 팝업 확인
  const confirmBtn1 = driver.$('android=new UiSelector().text("확인")');
  await confirmBtn1.waitForDisplayed({ timeout: 5000 });
  await confirmBtn1.click();

  // 간편번호 입력
  for (const digit of simplePin) {
    const key = driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
    await key.waitForDisplayed({ timeout: 5000 });
    await key.click();
  }

  // 초기화 버튼
  const resetBtn = driver.$('android=new UiSelector().text("초기화")');
  await resetBtn.waitForDisplayed({ timeout: 10000 });
  await resetBtn.click();

  // 최종 확인 팝업
  const confirmBtn2 = driver.$('android=new UiSelector().text("확인")');
  await confirmBtn2.waitForDisplayed({ timeout: 5000 });
  await confirmBtn2.click();

  await driver.pause(2000);
}

async function doCardAuth(driver: any) {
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

  // 카드번호: TextView 클릭 → transKeypad 숫자키 입력
  const cardNoField = driver.$('id=com.lcacApp:id/tv_card_auth_full_card_number');
  await cardNoField.waitForDisplayed({ timeout: 10000 });
  await cardNoField.click();
  for (const digit of cardno) {
    const key = driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
    await key.waitForDisplayed({ timeout: 5000 });
    await key.click();
  }
  // 입력 완료 후 다음 필드로 이동
  const doneBtn = driver.$('//android.widget.ImageView[@content-desc="입력완료"]');
  if (await doneBtn.isExisting()) await doneBtn.click();

  // 유효기간: MM / YY 각각 EditText에 직접 입력 (expiry는 "MMYY" 4자리 가정)
  const monthInput = driver.$('id=com.lcacApp:id/et_card_auth_full_expiry_date_month');
  await monthInput.waitForDisplayed({ timeout: 5000 });
  await monthInput.click();
  await monthInput.setValue(expiry.slice(0, 2));

  const yearInput = driver.$('id=com.lcacApp:id/et_card_auth_full_expiry_date_year');
  await yearInput.waitForDisplayed({ timeout: 5000 });
  await yearInput.click();
  await yearInput.setValue(expiry.slice(2, 4));

  // CVC: LinearLayout 클릭 → transKeypad 입력
  const cvcField = driver.$('id=com.lcacApp:id/ll_card_auth_full_cvc_4dbc_number');
  await cvcField.waitForDisplayed({ timeout: 5000 });
  await cvcField.click();
  for (const digit of cvc) {
    const key = driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
    await key.waitForDisplayed({ timeout: 5000 });
    await key.click();
  }

  // 카드 비밀번호: LinearLayout 클릭 → transKeypad 입력
  const cardPwField = driver.$('id=com.lcacApp:id/ll_card_auth_full_card_password');
  await cardPwField.waitForDisplayed({ timeout: 5000 });
  await cardPwField.click();
  for (const digit of cardpw) {
    const key = driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
    await key.waitForDisplayed({ timeout: 5000 });
    await key.click();
  }

  // 인증 버튼
  // const authSubmitBtn = driver.$('id=com.lcacApp:id/bt_card_auth_full_auth');
  // await authSubmitBtn.waitForDisplayed({ timeout: 5000 });
  // await authSubmitBtn.click();

  // 카드 인증 후 휴대폰 인증 화면 → "다음" 클릭
  const phoneAuthNext = driver.$('id=com.lcacApp:id/bt_appcard_entry_cert_bottom_auth');
  await phoneAuthNext.waitForDisplayed({ timeout: 10000 });
  await phoneAuthNext.click();

  // 휴대폰 인증 동의 바텀시트 → "전체 동의 후 인증" 클릭
  const termsAuthBtn = driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth');
  await termsAuthBtn.waitForDisplayed({ timeout: 10000 });
  await termsAuthBtn.click();

  // 앱카드 등록 인증번호는 SMS DB에 저장되지 않는(플래시 SMS류) 문자로 와서
  // content://sms로는 못 읽음 → 알림(dumpsys notification)에서 직접 추출.
  // 인증번호가 늦게 도착하는 케이스라 최대 2분30초까지 기다렸다가 안 오면 '시간연장' 1회 후 다시 대기.
  let otp: string | null = null;
  try {
    otp = await getLatestOtpFromNotification(driver, '인증번호', 4, 150000);
  } catch {
    console.log('[Log_06] 2분30초 내 인증번호 미수신 → 시간연장 후 재시도');
    const extendTimeBtn = driver.$('id=com.lcacApp:id/tv_auth_extend_time');
    await extendTimeBtn.waitForDisplayed({ timeout: 10000 });
    await extendTimeBtn.click();

    otp = await getLatestOtpFromNotification(driver, '인증번호', 4, 150000);
  }
  console.log('[Log_06] 입력할 otp:', otp);

  const otpInput = driver.$('id=com.lcacApp:id/et_bottom_sheet_auth_number_input_auth_number');
  await otpInput.waitForDisplayed({ timeout: 10000 });
  await otpInput.click();
  await otpInput.setValue(otp!);

  const authcheck = driver.$('id=com.lcacApp:id/buttonBottomSheet');
  await authcheck.waitForDisplayed({ timeout: 10000 });
  await authcheck.click();

  // MO 인증: SMS 앱으로 전환 후 전송
  await doMoAuthSend(driver);
}

describe('Log_06. 인증 > 내 명의 휴대폰이 아니라면 > 계좌 인증', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_06');

  test('Log_06-1. 계좌 인증 완료 후 간편번호 설정 페이지 노출', async (t) => {
    let pageShown = false;
    try {
      // 선행: 앱 등록계정 초기화
      //await resetRegistration(ctx.driver);

      await doCardAuth(ctx.driver);

      

      const simplePinPage = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호")]');
      await simplePinPage.waitForDisplayed({ timeout: 10000 });
      pageShown = await simplePinPage.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    // assert: 계좌 인증 완료 후 간편번호 설정 페이지 노출 여부
    assert.ok(pageShown, '간편번호 설정 페이지가 노출되지 않음');
  });
});
