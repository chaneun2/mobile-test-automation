import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const carrierXpath = readFileSync(
  join(__dirname, 'carrier.txt'),
  'utf8'
).trim();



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
const userName = userConfig.NAME ?? userConfig.name ?? '';
const userBirth = userConfig.BIRTH ?? userConfig.birth ?? '';
const userJuminLast = userConfig.JUMIN_LAST ?? userConfig.jumin_last ?? userConfig.juminLast ?? '';
//const userCarrier = userConfig.CARRIER ?? userConfig.carrier ?? '';

const pinConfig = parseKeyValueFile(join(__dirname, 'pin.txt'));
const pin = pinConfig.PIN?.replace(/\s*\/\/.*/, '') ?? '';
const simplePin = pinConfig.SIMPLE_PIN?.replace(/\s*\/\/.*/, '') ?? '';





// 1. 앱 활성화 및 위치 확인 팝업 처리
export async function activateAppAndHandlePopup(driver: any) {
  console.log('[1/6] 앱 활성화 및 위치 확인 팝업 처리...');
  await driver.activateApp('com.lcacApp');

  try {
    const locaConfirmBtn = await driver.$(
      '//android.widget.Button[@resource-id="com.lcacApp:id/bt_loca_confirm"]'
    );
    await locaConfirmBtn.waitForDisplayed({ timeout: 3000 });
    await locaConfirmBtn.click();
    console.log('[1/6] ✓ 위치 확인 팝업 클릭');
  } catch {
    console.log('[1/6] 위치 확인 팝업 없음, 스킵');
  }
  console.log('[1/6] ✓ 앱 활성화 완료\n');
}

// 2. 본인 정보 입력
export async function enterUserInfo(driver: any) {
  if (!userName || !userBirth || !userJuminLast) {
    throw new Error('login/user-info.txt에 NAME, BIRTH, JUMIN_LAST 값을 넣어야 합니다.');
  }

  console.log('[2/6] 본인 정보 입력 중...');
  const nameInput = await driver.$('id=com.lcacApp:id/editTextName');
  await nameInput.waitForDisplayed();
  await nameInput.click();
  await nameInput.setValue(userName);

  const confirmBtn = await driver.$('android=new UiSelector().text("확인")');
  await confirmBtn.waitForDisplayed();
  await confirmBtn.click();

  const birthInput = await driver.$(
  'id=com.lcacApp:id/editTextBirth'
);

await birthInput.waitForDisplayed();
await birthInput.click();
await birthInput.setValue(userBirth);

// 주민번호 뒷자리 첫 자리 입력 영역 클릭
const genderInput = await driver.$(
  'id=com.lcacApp:id/editTextGender'
);

await genderInput.waitForDisplayed();
await genderInput.click();
await genderInput.setValue(userJuminLast);

}

// 3. 통신사 선택
export async function selectCarrier(driver: any) {
  console.log('[3/6] 통신사 선택 시작...');

  try {
    // 팝업 뜰 때까지 대기
    await driver.pause(2000);

    console.log('[3/6] carrier.txt xpath 읽음'); //package.json밑에 xpath값 넣어주기
    console.log(carrierXpath);

    const carrierButton = await driver.$(
      carrierXpath
    );

    await carrierButton.waitForDisplayed({
      timeout: 2000,
    });

    // 클릭 전 대기
    await driver.pause(2000);

    await carrierButton.click();

    // 클릭 후 대기
    await driver.pause(2000);

    console.log('[3/6] ✓ 통신사 선택 완료');
  } catch (err) {
    console.error('[3/6] 통신사 선택 실패', err);
    throw err;
  }
}

// 4. 본인인증 진행
export async function requestAuthentication(driver: any) {
  console.log('[4/6] 본인인증 진행 중...');
  const requestAuthBtn = await driver.$('id=com.lcacApp:id/buttonRequestAuth');
  await requestAuthBtn.waitForDisplayed();
  await requestAuthBtn.click();

  const termsBtn = await driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth');
  await termsBtn.waitForDisplayed();
  await termsBtn.click();

  const authcheck = await driver.$(
  '//android.widget.Button[@resource-id="com.lcacApp:id/buttonBottomSheet"]'
);
await authcheck.waitForDisplayed({ timeout: 5000 });
await authcheck.click();

  //메시지전송
  const sendBtn = await driver.$(
    '//android.widget.ImageView[@resource-id="com.samsung.android.messaging:id/send_button_icon"]'
  );
  await sendBtn.waitForDisplayed({ timeout: 4000 });
  await sendBtn.click();

  await driver.pause(2000);
  await driver.activateApp('com.lcacApp');
  
  console.log('[4/6] ✓ 본인인증 진행 완료\n');
}

// 5-1. 카드 비번 입력
export async function enterCardPin(driver: any) {
  if (!pin) {
    throw new Error('login/pin.txt에 PIN 값을 넣어야 합니다.');
  }

  console.log('[5-1/6] 카드 비번 입력 중...');
  for (const digit of pin) {
    const key = await driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
    await key.waitForDisplayed({ timeout: 5000 });
    await key.click();
  }
  console.log('[5-1/6] ✓ 카드 비번 입력 완료\n');
}

// 5-2. 간편번호 입력
export async function enterSimplePin(driver: any) {
  if (!simplePin) {
    throw new Error('login/pin.txt에 SIMPLE_PIN 값을 넣어야 합니다.');
  }

  console.log('[5-2/6] 간편번호 입력 중...');
  for (const digit of simplePin) {
    const key = await driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
    await key.waitForDisplayed({ timeout: 3000 });
    await key.click();
  }

  for (const digit of simplePin) {
    const key = await driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
    await key.waitForDisplayed({ timeout: 2000 });
    await key.click();
  }
  console.log('[5-2/6] ✓ 간편번호 입력 완료\n');
}

// 6. 디폴트 팝업 종료
export async function closeDefaultPopups(driver: any) {
  console.log('[6/6] 디폴트 팝업 종료 처리 중...');
  try {
    const biometricSkipBtn = await driver.$(
      'id=com.samsung.android.biometrics.app.setting:id/button_negative'
    );
    await biometricSkipBtn.waitForDisplayed({ timeout: 5000 });
    await biometricSkipBtn.click();
    console.log('[6/6] ✓ 생체인증 팝업 스킵');
  } catch {
    console.log('[6/6] 생체인증 팝업 없음');
  }

  await driver.pause(5000);

  try {
    const closeBtn = await driver.$(
      '//android.widget.Button[@content-desc="페이지 닫기"]'
    );
    await closeBtn.waitForDisplayed({ timeout: 7000 });
    await closeBtn.click();
    console.log('[6/6] ✓ 페이지 닫기 클릭');
  } catch {}

  try {
    const laterBtn = await driver.$(
      '//android.widget.Button[@resource-id="btn_ui" and @text="다음에"]'
    );
    await laterBtn.waitForDisplayed({ timeout: 2000 });
    await laterBtn.click();
    console.log('[6/6] ✓ 다음에 클릭');
  } catch {}

  await driver.back();
  await driver.back();
  await driver.back();
  await driver.back();
  console.log('[6/6] ✓ 디폴트 팝업 종료 완료\n');
}

// 7. 앱 종료 팝업 처리 ('더 구경하기' / '앱종료')
export async function handleExitPopup(driver: any) {
  console.log('[7/7] 앱 종료 팝업 확인 중...');
  try {
    const keepBtn = await driver.$('android=new UiSelector().text("더 구경하기")');
    await keepBtn.waitForDisplayed({ timeout: 3000 });
    await keepBtn.click();
    console.log('[7/7] ✓ 더 구경하기 클릭 — 팝업 해제');
  } catch {
    console.log('[7/7] 앱 종료 팝업 없음, 스킵');
  }
}

// 전체 로그인 플로우
export async function runAppLogin(driver: any) {
  console.log('\n=== 앱 로그인 플로우 시작 ===\n');
  await activateAppAndHandlePopup(driver);
  await enterUserInfo(driver);
  await selectCarrier(driver);
  await requestAuthentication(driver);
  await enterCardPin(driver);
  await enterSimplePin(driver);
  await closeDefaultPopups(driver);
  console.log('=== 앱 로그인 플로우 완료 ===\n');
}
