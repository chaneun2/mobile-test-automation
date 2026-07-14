import { remote } from 'webdriverio';
import fs from 'fs';

function parseKeyValueFile(path: string) {
  const text = fs.readFileSync(path, 'utf8');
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

const userConfig = parseKeyValueFile('user-info.txt');
const userName = userConfig.NAME ?? userConfig.name ?? '';
const userBirth = userConfig.BIRTH ?? userConfig.birth ?? '';
const userPhoneLast = userConfig.PHONE_LAST ?? userConfig.phoneLast ?? '';

if (!userName || !userBirth) {
  throw new Error('user-info.txt에 NAME 및 BIRTH 값을 넣어야함. 예: NAME=테스트\nBIRTH=900101');
} //user-info.txt에 테스트할 계정 정보 넣기 (나중에 각 로컬에 저장 후 불러오게 수정 필요)

async function run() {
  let driver: Awaited<ReturnType<typeof remote>> | undefined;

  try {
    // 디바이스 ID는 `run-all.ts`가 설정하는 env `npm_config_device`를 우선 사용
    const deviceId = process.env.npm_config_device ?? process.env.DEVICE ?? '';

    // 모바일 설정 파일이 있으면 읽어와 기본값으로 사용
    let mobileSettings: any = {};
    try {
      mobileSettings = JSON.parse(fs.readFileSync('../mobile-settings.json', 'utf8'));
    } catch (e) {
      // 파일 없으면 무시
    }

    const remoteOptions: any = {
      hostname: mobileSettings.hostname ?? '127.0.0.1',
      port: mobileSettings.port ?? 4723,
      path: mobileSettings.path ?? '/',
      capabilities: {
        ...(mobileSettings.capabilities ?? {
          platformName: 'Android',
          'appium:automationName': 'UiAutomator2'
        }),
        // 연결된 디바이스가 있으면 udid/deviceName에 설정
        ...(deviceId ? { 'appium:udid': deviceId, 'appium:deviceName': deviceId } : {})
      }
    };

    console.log('remote options:', JSON.stringify(remoteOptions, null, 2));

    driver = await remote(remoteOptions);

    // 앱 실행
    await driver.activateApp('com.lcacApp');

    const locaConfirmBtn = await driver.$(
  '//android.widget.Button[@resource-id="com.lcacApp:id/bt_loca_confirm"]'
);

if (
  await locaConfirmBtn.isExisting() &&
  await locaConfirmBtn.isDisplayed()
) {
  await locaConfirmBtn.click();
}

    // 이름 입력
    const nameInput = await driver.$('id=com.lcacApp:id/editTextName');
    await nameInput.waitForDisplayed();
    await nameInput.click();
    await nameInput.setValue(userName); //user-info.txt name 값 입력

    // 확인
    const confirmBtn = await driver.$(
      'android=new UiSelector().text("확인")'
    );
    await confirmBtn.waitForDisplayed();
    await confirmBtn.click();

    // 생년월일 입력
    const birthInput = await driver.$('id=com.lcacApp:id/editTextBirth');
    await birthInput.waitForDisplayed();
    await birthInput.click();
    await birthInput.setValue(userBirth); //user-info.txt birth 값 입력
    await driver.pressKeyCode(9); // Tab 키 입력

    // SKT 알뜰폰 선택
    const sktMvno = await driver.$(
      'android=new UiSelector().text("SKT 알뜰폰")'
    );
    await sktMvno.waitForDisplayed();
    await sktMvno.click();

    // 인증 요청
    const requestAuthBtn = await driver.$(
      'id=com.lcacApp:id/buttonRequestAuth'
    );
    await requestAuthBtn.waitForDisplayed();
    await requestAuthBtn.click();

    // 약관 전체 동의
    const termsBtn = await driver.$(
      'id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth'
    );
    await termsBtn.waitForDisplayed();
    await termsBtn.click();

    // ===== 푸시 메시지에서 인증번호 추출 (선택) =====
    // 실제 기기 환경에 따라 알림/토스트 방식

    // 본인인증 버튼 클릭
    const authcheck = await driver.$('id=com.lcacApp:id/buttonBottomSheet');
    await authcheck.waitForDisplayed({ timeout: 10000 });
    await authcheck.click();

    // 메시지 앱이 자동으로 열릴 때까지 대기
    const sendBtn = await driver.$(
      '//android.widget.ImageView[@resource-id="com.samsung.android.messaging:id/send_button_icon"]'
    );
    await sendBtn.waitForDisplayed({ timeout: 15000 });

    // 전송 버튼 클릭
    await sendBtn.click();

        // 전송 완료 대기
    await driver.pause(2000);

    // 로카앱 복귀
    await driver.activateApp('com.lcacApp');

    // PIN 파일 읽기
    const config = fs.readFileSync('pin.txt', 'utf8');

    const pin =
        config.match(/PIN=(\d+)/)?.[1] ?? '';

    const simplePin =
          config.match(/SIMPLE_PIN=(\d+)/)?.[1] ?? '';

    // 보안키패드 입력 카드비번
    for (const digit of pin) {
      const key = await driver.$(
        `//android.widget.ImageView[@content-desc="${digit}"]`
      );

      await key.waitForDisplayed({ timeout: 5000 });
      await key.click();
    }

    // PIN 파일 읽기
    //const pin = fs.readFileSync('pin.txt', 'utf8').trim();

    // 보안키패드 입력 = 간편비번
    for (const digit of simplePin) {
        const key = await driver.$(
    `//android.widget.ImageView[@content-desc="${digit}"]`
      );

     await key.click();
    }

    for (const digit of simplePin) {
        const key = await driver.$(
    `//android.widget.ImageView[@content-desc="${digit}"]`
      );

     await key.click();
    }

    // 생체인증 등록 스킵 (있으면 클릭, 없으면 넘어감)
try {
  const biometricSkipBtn = await driver.$(
    'id=com.samsung.android.biometrics.app.setting:id/button_negative'
  );

  await biometricSkipBtn.waitForDisplayed({
    timeout: 3000
  });

  await biometricSkipBtn.click();

  console.log('생체인증 등록 스킵');
} catch {
  console.log('생체인증 팝업 없음');
}

await driver.pause(5000); //5초대기

// "페이지 닫기" 팝업 처리
try {
  const closeBtn = await driver.$(
    '//android.widget.Button[@content-desc="페이지 닫기"]'
  );

  await closeBtn.waitForDisplayed({
    timeout: 2000
  });

  await closeBtn.click();

  console.log('페이지 닫기 클릭');
} catch {}

// "다음에" 팝업 처리
try {
  const laterBtn = await driver.$(
    '//android.widget.Button[@resource-id="btn_ui" and @text="다음에"]'
  );

  await laterBtn.waitForDisplayed({
    timeout: 2000
  });

  await laterBtn.click();

  console.log('다음에');
} catch {}



await driver.back(); //연결할기관
await driver.back(); //다음에할게요
//await driver.back(); //연결할기관
//await driver.back(); //손봐야함 .. 


  } finally {
    if (driver) {
      await driver.deleteSession();
    }
  }
}

run();