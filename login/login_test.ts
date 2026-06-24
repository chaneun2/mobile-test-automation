import { readFileSync } from 'fs';
import { createInterface } from 'readline';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { test, describe } from 'node:test';

import { useDriver } from '../base.ts';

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
const userPhoneLast = userConfig.PHONE_LAST ?? userConfig.phoneLast ?? '';
const userCarrier = userConfig.CARRIER ?? userConfig.carrier ?? '';

const pinConfig = parseKeyValueFile(join(__dirname, 'pin.txt'));
const pin = pinConfig.PIN ?? pinConfig.pin ?? '';
const simplePin = pinConfig.SIMPLE_PIN ?? pinConfig.simplePin ?? '';

const carrierNames = [
  'SKT',
  'KT',
  'LG U+',
  'SKT 알뜰폰',
  'KT 알뜰폰',
  'LG U+ 알뜰폰',
];

const carrierXpaths = [
  `(//android.widget.LinearLayout[@resource-id="com.lcacApp:id/layout_list_item_background"])[1]`,
  `(//android.widget.LinearLayout[@resource-id="com.lcacApp:id/layout_list_item_background"])[2]`,
  `(//android.widget.LinearLayout[@resource-id="com.lcacApp:id/layout_list_item_background"])[3]`,
  `(//android.widget.LinearLayout[@resource-id="com.lcacApp:id/layout_list_item_background"])[4]`,
  `(//android.widget.LinearLayout[@resource-id="com.lcacApp:id/layout_list_item_background"])[5]`,
  `(//android.widget.LinearLayout[@resource-id="com.lcacApp:id/layout_list_item_background"])[6]`,
];

async function chooseCarrier(options: string[]) {
  const configured = userCarrier.trim();
  if (configured) {
    const match = options.find((opt) => opt === configured);
    if (match) return match;
  }

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  console.log('통신사를 선택하세요:');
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

const selectedCarrier = await chooseCarrier(carrierNames);
const selectedCarrierIndex = carrierNames.findIndex((opt) => opt === selectedCarrier);
const selectedCarrierXpath = carrierXpaths[selectedCarrierIndex];

if (!userName || !userBirth || !userJuminLast) {
  throw new Error('login/user-info.txt에 NAME, BIRTH, JUMIN_LAST 값을 넣어야 합니다. 예: NAME=테스트\nBIRTH=900101\nJUMIN_LAST=2');
}

if (!pin || !simplePin) {
  throw new Error('login/pin.txt에 PIN 및 SIMPLE_PIN 값을 넣어야 합니다.');
}

async function activateAppAndHandlePopup(driver: any) {
  await driver.activateApp('com.lcacApp');

  const locaConfirmBtn = await driver.$(
    '//android.widget.Button[@resource-id="com.lcacApp:id/bt_loca_confirm"]'
  );

  if ((await locaConfirmBtn.isExisting()) && (await locaConfirmBtn.isDisplayed())) {
    await locaConfirmBtn.click();
  }
}

async function enterUserInfo(driver: any) {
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

  // 먼저 정확한 xpath로 시도
  try {
    const carrierButton = await driver.$(selectedCarrierXpath);
    if (await carrierButton.isExisting()) {
      await carrierButton.waitForDisplayed({ timeout: 5000 });
      await carrierButton.click();
      return;
    }
    throw new Error('exact xpath not found');
  } catch (err) {
    console.log('기본 xpath로 통신사 클릭 실패, 대체 로직 시도:', selectedCarrier, err?.message ?? err);

    // 화면에 있는 항목들의 텍스트를 수집해서 디버깅 로그로 출력
    try {
      const items = await driver.$$(`//android.widget.TextView[@resource-id="com.lcacApp:id/tv_bottom_sheet_list_item_title"]`);
      const texts: string[] = [];
      for (const it of items) {
        try {
          const t = (await it.getText()) || '';
          texts.push(t);
        } catch {}
      }
      console.log('화면에 보이는 통신사 항목들:', texts);

      // contains 매칭 시도
      for (const it of items) {
        try {
          const t = (await it.getText()) || '';
          if (!t) continue;
          if (t.includes(selectedCarrier) || selectedCarrier.includes(t)) {
            console.log('부분매칭으로 클릭:', t);
            await it.click();
            return;
          }
        } catch {}
      }
    } catch (e) {
      console.log('항목 수집 실패:', e);
    }

    // 마지막 폴백: phone_info 순서 기반 인덱스 클릭
    try {
      const idx = carrierNames.findIndex((c) => c === selectedCarrier) + 1;
      if (idx > 0) {
        const idxElem = await driver.$(`(//android.widget.LinearLayout[@resource-id="com.lcacApp:id/layout_list_item_background"])[${idx}]`);
        if (await idxElem.isExisting()) {
          await idxElem.waitForDisplayed({ timeout: 3000 });
          await idxElem.click();
          console.log('인덱스 폴백으로 클릭:', idx);
          return;
        }
      }
    } catch (e) {
      console.log('인덱스 폴백 실패:', e);
    }

    throw new Error('통신사 선택 요소를 찾을 수 없습니다: ' + selectedCarrier);
  }
}

async function requestAuthentication(driver: any) {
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
}

async function enterPinCodes(driver: any) {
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
}

async function closePostLoginPopups(driver: any) {
  try {
    const biometricSkipBtn = await driver.$(
      'id=com.samsung.android.biometrics.app.setting:id/button_negative'
    );
    await biometricSkipBtn.waitForDisplayed({ timeout: 3000 });
    await biometricSkipBtn.click();
    console.log('생체인증 등록 스킵');
  } catch {
    console.log('생체인증 팝업 없음');
  }

  await driver.pause(5000);

  try {
    const closeBtn = await driver.$(
      '//android.widget.Button[@content-desc="페이지 닫기"]'
    );
    await closeBtn.waitForDisplayed({ timeout: 2000 });
    await closeBtn.click();
    console.log('페이지 닫기 클릭');
  } catch {}

  try {
    const laterBtn = await driver.$(
      '//android.widget.Button[@resource-id="btn_ui" and @text="다음에"]'
    );
    await laterBtn.waitForDisplayed({ timeout: 2000 });
    await laterBtn.click();
    console.log('다음에');
  } catch {}

  await driver.back();
  await driver.back();
  await driver.back();
  await driver.back();
}

describe('앱 로그인 및 실행', () => {
  const { ctx, captureFailure } = useDriver();

  test('앱 실행 및 위치 확인 팝업 처리', async (t) => {
    try {
      await activateAppAndHandlePopup(ctx.driver);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('사용자 정보 입력 및 SKT 알뜰폰 선택', async (t) => {
    try {
      await enterUserInfo(ctx.driver);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('본인인증 요청 및 메시지 앱 전환', async (t) => {
    try {
      await requestAuthentication(ctx.driver);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('PIN 및 간편번호 입력', async (t) => {
    try {
      await enterPinCodes(ctx.driver);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('추가 팝업 종료 및 뒤로가기 완료', async (t) => {
    try {
      await closePostLoginPopups(ctx.driver);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });
});
