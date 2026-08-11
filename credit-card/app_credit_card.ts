import { readFileSync } from 'fs';
import { execSync } from 'child_process';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

function parseKeyValueFile(path: string) {
  const text = readFileSync(path, 'utf8');
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .reduce<Record<string, string>>((acc, line) => {
      const [key, ...rest] = line.split('=');
      acc[key.trim()] = rest.join('=').trim();
      return acc;
    }, {});
}

const userConfig = parseKeyValueFile(join(__dirname, 'user-info.txt'));
const userName = userConfig.NAME ?? '';
const userBirth = userConfig.BIRTH ?? '';
const userJuminLast = userConfig.JUMIN_LAST ?? '';
// const userCarrier = userConfig.CARRIER1 ?? '';
const userPhone = userConfig.PHONE_NUM ?? '';


// 1. 신용카드 신청 화면 진입

export async function navigateToCreditCardApply(driver: any) {
  console.log('[1] 신용카드 신청 화면 진입 중...');

  // 전체 메뉴 클릭
  const menuBtn = await driver.$('//androidx.compose.ui.platform.ComposeView[@resource-id="com.lcacApp:id/cv_main_header"]/android.view.View/android.view.View/android.view.View[5]');
  await menuBtn.waitForDisplayed();
  await menuBtn.click();

  //신용카드 검색 
  const searchInput = await driver.$('//android.widget.EditText');
  await searchInput.waitForDisplayed(2000);
  await searchInput.click();
  await searchInput.setValue('신용카드');  // \n이 엔터

  //검색 클릭
  const searchBtn = await driver.$('//android.view.View[@resource-id="loca-app"]/android.view.View[2]/android.view.View/android.view.View/android.view.View/android.widget.Image[2]');
  await searchBtn.waitForDisplayed(1000);
  await searchBtn.click();

  //신용카드 클릭
  const creditCardMenu = await driver.$('//android.widget.TextView[@text="신용카드"]');
  await creditCardMenu.waitForDisplayed(2000);
  await creditCardMenu.click();

  //아래로 스크롤
  await driver.$(
  'android=new UiScrollable(new UiSelector().scrollable(true)).scrollToEnd(2)'
);

  //모든신용카드보기
  const allCardBtn = await driver.$('//android.widget.TextView[@text="모든 신용카드 보기"]');
  await allCardBtn.waitForDisplayed(2000);
  await allCardBtn.click();

  //카드 선택 (디지로카 london)
  const cardBtn = await driver.$('//android.widget.Button[@text="디지로카 London 결제 방식도 내 취향에 맞게 나를 위한 스마트 라이프"]');
  await cardBtn.waitForDisplayed(2000);
  await cardBtn.click();

  //카드 신청 버튼 클릭
  const applyBtn = await driver.$('//android.widget.Button[@text="카드 신청"]');
  await applyBtn.waitForDisplayed();
  await applyBtn.click();



  console.log('[1] ✓ 신용카드 신청 화면 진입 완료\n');
}

// 2. 카드 선택
export async function selectCard(driver: any) {
  console.log('[2] 카드 신청 정보 입력 중...');

  //카드 브랜드 선택
  const applyBtn = await driver.$('//android.view.View[@text="AMEX20,000원"]');
  await applyBtn.waitForDisplayed();
  await applyBtn.click();

  //다음 버튼 클릭
  const nextBtn = await driver.$('//android.widget.Button[@resource-id="btn_CD_5_3S_btn_03"]');
  await nextBtn.waitForDisplayed(2000);
  await nextBtn.click();


  //하나만 신청하기
  const oneApplyBtn = await driver.$('//android.widget.Button[@resource-id="btn_ui" and @text="하나만 신청하기"]');
  await oneApplyBtn.waitForDisplayed(3000);
  await oneApplyBtn.click();
  

  console.log('[2] ✓ 카드 신청 정보 완료\n');
}

// 3. 본인 정보 입력
export async function enterApplicantInfo(driver: any) {
  if (!userName || !userBirth || !userJuminLast) {
    throw new Error('credit-card/user-info.txt에 NAME, BIRTH, JUMIN_LAST 값을 넣어야 합니다.');
  }

  console.log('[3] 본인 정보 입력 중...');

  //생년월일 채우기
  const birthInput = await driver.$('//android.widget.EditText[@resource-id="ipt_CD_5_5S_ipt_06"]');
  await birthInput.waitForDisplayed();
  await birthInput.setValue(userBirth);
  
  //주민번호 뒷자리
  const juminInput = await driver.$('//android.widget.EditText[@resource-id="ipt_CD_5_5S_ipt_07"]');
  await juminInput.waitForDisplayed();
  await juminInput.click();
  for (const digit of userJuminLast) {
    const key = await driver.$(`//android.widget.Button[@content-desc="${digit}"]`);
    await key.waitForDisplayed({ timeout: 3000 });
    await key.click();
  }

  //통신사 선택 (고정 좌표 탭 - SKT알뜰폰 기준 x:202, y:1703)
  // const carrierOrder = ['SKT', 'KT', 'LGU+', 'SKT알뜰폰', 'KT알뜰폰', 'LGU+알뜰폰'];
  // const carrierIdx = carrierOrder.indexOf(userCarrier);
  // if (carrierIdx === -1) throw new Error(`user-info.txt의 CARRIER1 값 "${userCarrier}"이 carrierOrder에 없습니다.`);

  const carrierBtn = await driver.$('//android.widget.Button[@resource-id="btn_CD_5_5S_2B_carrier_select"]');
  await carrierBtn.waitForDisplayed();
  await carrierBtn.click();
  await driver.pause(2000);

  await driver.action('pointer')
    .move({ duration: 0, x: 202, y: 1703 })
    .down({ button: 0 })
    .pause(100)
    .up({ button: 0 })
    .perform();
  await driver.pause(500);



  //휴대폰번호 입력
  const phoneInput = await driver.$('//android.widget.EditText[@resource-id="ipt_CD_5_5S_2B_phoneNum_input"]');
  await phoneInput.waitForDisplayed();
  await phoneInput.setValue(userPhone);


  //다음 버튼 클릭
  const nextBtn = await driver.$('//android.widget.Button[@resource-id="btn_CD_5_5S_btn_02"]');
  await nextBtn.waitForDisplayed();
  await nextBtn.click();

  console.log('[3] ✓ 본인 정보 입력 완료\n');
}

// 4. 본인 확인 진행
export async function agreeToTerms(driver: any) {
  console.log('[4] 본인 확인 중...(휴인증)');

  // 휴대폰 인증 선택
  await driver.pause(2000);
  const phoneAuthBtn = await driver.$('//android.view.View[@content-desc="휴대폰 인증"]');
  await phoneAuthBtn.waitForDisplayed({ timeout: 5000 });
  await phoneAuthBtn.click();

  // 전체동의하고 인증 버튼 클릭
  const allAgreeBtn = await driver.$('//android.widget.Button[@resource-id="btn_ui" and @text="전체동의하고 인증"]');
  await allAgreeBtn.waitForDisplayed({ timeout: 5000 });
  await allAgreeBtn.click();

  // 인증번호 발송 확인 버튼 클릭(얼럿)
  const beforeSend = Date.now();
  const confirmBtn = await driver.$('//android.widget.Button[@resource-id="btn_ui" and @text="확인"]');
  await confirmBtn.waitForDisplayed({ timeout: 5000 });
  await confirmBtn.click();

  // SMS 수신 대기 후 인증번호 6자리 추출
  let authCode = '';
  const smsDeadline = Date.now() + 10000;
  while (Date.now() < smsDeadline) {
    const smsOutput = execSync('adb shell content query --uri content://sms/inbox').toString();
    for (const row of smsOutput.split('Row:').slice(1)) {
      const dateMatch = row.match(/date=(\d+)/);
      const bodyMatch = row.match(/인증번호 \[(\d{6})\]/);
      if (dateMatch && bodyMatch && Number(dateMatch[1]) > beforeSend) {
        authCode = bodyMatch[1];
        break;
      }
    }
    if (authCode) break;
    await driver.pause(3000);
  }
  if (!authCode) throw new Error('SMS 인증번호 수신 시간 초과 (10초)');
  console.log(`[4] 인증번호 추출: ${authCode}`);

  const authInput = await driver.$('//android.widget.EditText[@resource-id="ipt_CD_5_5S_3B_ipt_01"]');
  await authInput.waitForDisplayed({ timeout: 5000 });
  await authInput.setValue(authCode);

  console.log('[4] ✓ 약관 동의 완료\n');
}

// 5. 신청 완료 확인
export async function confirmApplication(driver: any) {
  console.log('[5] 신청 완료 확인 중...');

  // TODO: 완료 화면 selector 채우기
  // const completionText = await driver.$('id=com.lcacApp:id/');
  // await completionText.waitForDisplayed({ timeout: 10000 });

  console.log('[5] ✓ 신용카드 신청 완료\n');
}
