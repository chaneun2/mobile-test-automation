import { readFileSync } from 'fs';
import { createInterface } from 'readline';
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
const userName = userConfig.NAME ?? userConfig.name ?? '';
const userBirth = userConfig.BIRTH ?? userConfig.birth ?? '';
const userJuminLast = userConfig.JUMIN_LAST ?? userConfig.jumin_last ?? userConfig.juminLast ?? '';
const userCarrier = userConfig.CARRIER ?? userConfig.carrier ?? '';

const pinConfig = parseKeyValueFile(join(__dirname, 'pin.txt'));
const pin = pinConfig.PIN?.replace(/\s*\/\/.*/, '') ?? '';
const simplePin = pinConfig.SIMPLE_PIN?.replace(/\s*\/\/.*/, '') ?? '';

const carrierNames = [
  'SKT',
  'KT',
  'LG U+',
  'SKT 알뜰폰',
  'KT 알뜰폰',
  'LG U+ 알뜰폰',
];

const carrierXpaths = [
  `//android.widget.TextView[@resource-id="com.lcacApp:id/tv_bottom_sheet_list_item_title" and @text="SKT"]`,
  `//android.widget.TextView[@resource-id="com.lcacApp:id/tv_bottom_sheet_list_item_title" and @text="KT"]`,
  `//android.widget.TextView[@resource-id="com.lcacApp:id/tv_bottom_sheet_list_item_title" and @text="LG U+"]`,
  `//android.widget.TextView[@resource-id="com.lcacApp:id/tv_bottom_sheet_list_item_title" and @text="SKT 알뜰폰"]`,
  `//android.widget.TextView[@resource-id="com.lcacApp:id/tv_bottom_sheet_list_item_title" and @text="KT 알뜰폰"]`,
  `//android.widget.TextView[@resource-id="com.lcacApp:id/tv_bottom_sheet_list_item_title" and @text="LG U+ 알뜰폰"]`,
];

async function chooseCarrier(options: string[]) {
  const configured = userCarrier.trim();
  if (configured) {
    const match = options.find((opt) => opt === configured);
    if (match) {
      console.log(`[통신사] 설정된 통신사 사용: ${match}`);
      return match;
    }
  }

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  console.log('\n통신사를 선택하세요:');
  options.forEach((option, index) => console.log(`  ${index + 1}. ${option}`));

  const choice = await new Promise<string>((resolve) => {
    rl.question('\n번호를 입력하세요: ', (answer) => {
      rl.close();
      const index = Number(answer.trim()) - 1;
      resolve(options[Math.max(0, Math.min(index, options.length - 1))]);
    });
  });

  console.log(`선택된 통신사: ${choice}`);
  return choice;
}

export async function runAppLogin(driver: any) {
  // 설정 검증
  if (!userName || !userBirth || !userJuminLast) {
    throw new Error('login/user-info.txt에 NAME, BIRTH, JUMIN_LAST 값을 넣어야 합니다. 예: NAME=테스트\nBIRTH=900101\nJUMIN_LAST=2');
  }

  if (!pin || !simplePin) {
    throw new Error('login/pin.txt에 PIN 및 SIMPLE_PIN 값을 넣어야 합니다.');
  }

  // 통신사 선택
  const selectedCarrier = await chooseCarrier(carrierNames);
  const selectedCarrierIndex = carrierNames.findIndex((opt) => opt === selectedCarrier);
  const selectedCarrierXpath = carrierXpaths[selectedCarrierIndex];

  console.log('=== 앱 로그인 플로우 시작 ===');

  // 1. 앱 활성화 및 위치 확인 팝업 처리
  console.log('[1] 앱 활성화 및 위치 확인 팝업 처리...');
  await driver.activateApp('com.lcacApp');

  const locaConfirmBtn = await driver.$(
    '//android.widget.Button[@resource-id="com.lcacApp:id/bt_loca_confirm"]'
  );

  if ((await locaConfirmBtn.isExisting()) && (await locaConfirmBtn.isDisplayed())) {
    await locaConfirmBtn.click();
  }
  console.log('[1] ✓ 앱 활성화 완료');

  // 2. 사용자 정보 입력
  console.log('[2] 사용자 정보 입력 중...');
  const nameInput = await driver.$('id=com.lcacApp:id/editTextName');
  await nameInput.waitForDisplayed();
  await nameInput.click();
  await nameInput.setValue(userName);

  const confirmBtn = await driver.$('android=new UiSelector().text("확인")');
  await confirmBtn.waitForDisplayed();
  await confirmBtn.click();

  const birthInput = await driver.$('id=com.lcacApp:id/editTextBirth');
  await birthInput.waitForDisplayed();
  await birthInput.click();
  await birthInput.setValue(userBirth);

  for (const digit of userJuminLast) {
    const keyCode = 7 + Number(digit);
    await driver.pressKeyCode(keyCode);
  }

  console.log(`[2] ✓ 사용자 정보 입력 완료 (이름: ${userName}, 생년월일: ${userBirth})`);

  // 3. 통신사 선택
  console.log(`[3] 통신사 선택 중 (${selectedCarrier})...`);
  try {
    const carrierButton = await driver.$(selectedCarrierXpath);
    if (await carrierButton.isExisting()) {
      await carrierButton.waitForDisplayed({ timeout: 5000 });
      await carrierButton.click();
      console.log(`[3] ✓ 통신사 선택 완료`);
    } else {
      throw new Error('exact xpath not found');
    }
  } catch (err) {
    console.log(`[3] 기본 xpath 실패, 대체 로직 시도...`);

    try {
      const items = await driver.$$(`//android.widget.TextView[@resource-id="com.lcacApp:id/tv_bottom_sheet_list_item_title"]`);
      const texts: string[] = [];
      for (const it of items) {
        try {
          const t = (await it.getText()) || '';
          texts.push(t);
        } catch {}
      }
      console.log(`[3] 화면 항목: ${texts.join(', ')}`);

      for (const it of items) {
        try {
          const t = (await it.getText()) || '';
          if (!t) continue;
          if (t.includes(selectedCarrier) || selectedCarrier.includes(t)) {
            console.log(`[3] ✓ 부분매칭으로 선택: ${t}`);
            await it.click();
            console.log('[3] ✓ 통신사 선택 완료');
            break;
          }
        } catch {}
      }
    } catch (e) {
      console.log(`[3] 항목 수집 실패`, e);
    }

    try {
      const idx = carrierNames.findIndex((c) => c === selectedCarrier) + 1;
      if (idx > 0) {
        const idxElem = await driver.$(`(//android.widget.LinearLayout[@resource-id="com.lcacApp:id/layout_list_item_background"])[${idx}]`);
        if (await idxElem.isExisting()) {
          await idxElem.waitForDisplayed({ timeout: 3000 });
          await idxElem.click();
          console.log(`[3] ✓ 인덱스 폴백으로 선택: ${idx}`);
        }
      }
    } catch (e) {
      console.log(`[3] 인덱스 폴백 실패`, e);
      throw new Error('통신사 선택 실패: ' + selectedCarrier);
    }
  }

  // 4. 본인인증 요청
  console.log('[4] 본인인증 요청 중...');
  const requestAuthBtn = await driver.$('id=com.lcacApp:id/buttonRequestAuth');
  await requestAuthBtn.waitForDisplayed();
  await requestAuthBtn.click();

  const termsBtn = await driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth');
  await termsBtn.waitForDisplayed();
  await termsBtn.click();

  const authcheck = await driver.$('id=com.lcacApp:id/buttonBottomSheet');
  await authcheck.waitForDisplayed({ timeout: 10000 });
  await authcheck.click();

  const sendBtn = await driver.$(
    '//android.widget.ImageView[@resource-id="com.samsung.android.messaging:id/send_button_icon"]'
  );
  await sendBtn.waitForDisplayed({ timeout: 15000 });
  await sendBtn.click();

  await driver.pause(2000);
  await driver.activateApp('com.lcacApp');
  console.log('[4] ✓ 본인인증 요청 완료');

  // 5. PIN 및 간편번호 입력
  console.log('[5] PIN 및 간편번호 입력 중...');
  for (const digit of pin) {
    const key = await driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
    await key.waitForDisplayed({ timeout: 5000 });
    await key.click();
  }

  for (const digit of simplePin) {
    const key = await driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
    await key.click();
  }

  for (const digit of simplePin) {
    const key = await driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
    await key.click();
  }
  console.log('[5] ✓ PIN 및 간편번호 입력 완료');

  // 6. 추가 팝업 처리
  console.log('[6] 추가 팝업 처리 중...');
  try {
    const biometricSkipBtn = await driver.$(
      'id=com.samsung.android.biometrics.app.setting:id/button_negative'
    );
    await biometricSkipBtn.waitForDisplayed({ timeout: 3000 });
    await biometricSkipBtn.click();
    console.log('[6.1] ✓ 생체인증 팝업 스킵');
  } catch {
    console.log('[6.1] 생체인증 팝업 없음');
  }

  await driver.pause(5000);

  try {
    const closeBtn = await driver.$(
      '//android.widget.Button[@content-desc="페이지 닫기"]'
    );
    await closeBtn.waitForDisplayed({ timeout: 2000 });
    await closeBtn.click();
    console.log('[6.2] ✓ 페이지 닫기 클릭');
  } catch {}

  try {
    const laterBtn = await driver.$(
      '//android.widget.Button[@resource-id="btn_ui" and @text="다음에"]'
    );
    await laterBtn.waitForDisplayed({ timeout: 2000 });
    await laterBtn.click();
    console.log('[6.3] ✓ 다음에 클릭');
  } catch {}

  await driver.back();
  await driver.back();
  await driver.back();
  await driver.back();
  console.log('[6] ✓ 추가 팝업 처리 완료');

  console.log('=== 앱 로그인 플로우 완료 ===\n');
}
