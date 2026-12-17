import { spawn } from 'child_process';
import { Browser } from 'webdriverio';

export async function ensureAppium(): Promise<void> {
  try {
    const res = await fetch('http://localhost:4723/status', { signal: AbortSignal.timeout(3000) });
    if (res.ok) {
      console.log('[Appium] 이미 실행 중');
      return;
    }
  } catch {}

  console.log('[Appium] 서버 시작 중...');
  const proc = spawn('appium', ['--allow-insecure=*:adb_shell'], { detached: true, stdio: 'ignore', env: process.env });
  proc.unref();

  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 1500));
    try {
      const res = await fetch('http://localhost:4723/status', { signal: AbortSignal.timeout(2000) });
      if (res.ok) { console.log('[Appium] 서버 준비됨'); return; }
    } catch {}
  }
  throw new Error('[Appium] 서버 시작 실패 (30초 초과)');
}

// ── 공통 flow 헬퍼 ───────────────────────────────────────────────

/** 앱 실행 → 이름/생년월일/성별/통신사 입력 → 인증요청 버튼까지 */
export async function doMoAuthStart(driver: Browser, info: {
  name: string; birth: string; sex: string; mobile: string;
}): Promise<void> {
  await driver.activateApp('com.lcacApp');
  await driver.pause(2000);

  const locaBtn = driver.$('//android.widget.Button[@resource-id="com.lcacApp:id/bt_loca_confirm"]');
  if (await locaBtn.isExisting() && await locaBtn.isDisplayed()) await locaBtn.click();

  const nameInput = driver.$('id=com.lcacApp:id/editTextName');
  await nameInput.waitForDisplayed();
  await nameInput.click();
  await nameInput.setValue(info.name);

  const confirmBtn = driver.$('android=new UiSelector().text("확인")');
  await confirmBtn.waitForDisplayed();
  await confirmBtn.click();

  const birthInput = driver.$('id=com.lcacApp:id/editTextBirth');
  await birthInput.waitForDisplayed();
  await birthInput.click();
  await birthInput.setValue(info.birth);
  await driver.pressKeyCode(info.sex === '1' ? 8 : 9);

  await driver.$(`android=new UiSelector().text("${info.mobile}")`).waitForDisplayed();
  await driver.$(`android=new UiSelector().text("${info.mobile}")`).click();

  await driver.$('id=com.lcacApp:id/buttonRequestAuth').waitForDisplayed();
  await driver.$('id=com.lcacApp:id/buttonRequestAuth').click();

  await driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth').waitForDisplayed();
  await driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth').click();

  // MO 발신 확인 버튼 — 클릭 시 Samsung Messages 앱으로 전환됨 (충분한 로딩 시간 필요)
  const authcheck = driver.$('id=com.lcacApp:id/buttonBottomSheet');
  await authcheck.waitForDisplayed({ timeout: 30000 });
  await authcheck.click();
}

/** MO 인증 SMS 전송 (수정 없이) 후 앱 복귀 */
export async function doMoAuthSend(driver: Browser): Promise<void> {
  // Samsung Messages 앱 로딩 대기 (전체 동의 후 인증 클릭 후 앱 전환 시간 확보)
  await driver.pause(4000);

  // 전송 버튼 — ImageView 클래스 고정 XPath 대신 resourceId만으로 탐색 (클래스 변경 대응)
  const sendBtn = driver.$('android=new UiSelector().resourceId("com.samsung.android.messaging:id/send_button_icon")');
  await sendBtn.waitForDisplayed({ timeout: 30000 });
  await sendBtn.click();
  await driver.pause(5000);
  await driver.activateApp('com.lcacApp');
}

/**
 * "본인 인증"(휴대폰 인증) 화면 - Log_11의 아이디(휴대폰 인증) 플로우와 동일한 화면.
 * doMoAuthStart와는 다른 resource-id 체계(mobile_phone_auth_*)를 쓰는 별도 화면이라 분리함.
 * 이름/주민번호 입력 → 통신사 바텀시트 자동 노출 → 선택 → 인증요청까지 진행.
 * 휴대폰번호는 이미 등록된 번호로 고정 표시되어 입력하지 않음.
 */
export async function doMobilePhoneAuth(driver: Browser, info: {
  name: string; birth: string; jumin: string; mobile: string;
}): Promise<void> {
  const nameInput = driver.$('id=com.lcacApp:id/lcet_mobile_phone_auth_name');
  await nameInput.waitForDisplayed({ timeout: 10000 });
  await nameInput.click();
  await nameInput.setValue(info.name);

  const juminFrontInput = driver.$('id=com.lcacApp:id/et_mobile_phone_auth_front_resident_registration_number');
  await juminFrontInput.waitForDisplayed({ timeout: 10000 });
  await juminFrontInput.click();
  await juminFrontInput.setValue(info.birth);

  const juminBackInput = driver.$('id=com.lcacApp:id/et_mobile_phone_auth_back_resident_registration_number');
  await juminBackInput.waitForDisplayed({ timeout: 10000 });
  await juminBackInput.click();
  await juminBackInput.setValue(info.jumin);

  // 주민번호 뒷자리 입력 완료 시 "통신사 선택" 바텀시트가 자동으로 뜸
  const mobileOption = driver.$(`android=new UiSelector().text("${info.mobile}")`);
  await mobileOption.waitForDisplayed({ timeout: 15000 });
  await mobileOption.click();

  // 이 화면(재설정/재인증)에서는 휴대폰번호가 이미 등록된 번호로 고정 표시되어
  // 입력이 불가능한 상태라 별도 입력 없이 바로 인증요청으로 진행
  const requestAuthBtn = driver.$('id=com.lcacApp:id/bt_mobile_phone_auth_bottom_auth');
  await requestAuthBtn.waitForDisplayed({ timeout: 10000 });
  await requestAuthBtn.click();

  const agreeBtn = driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth');
  await agreeBtn.waitForDisplayed({ timeout: 10000 });
  await agreeBtn.click();
}

// 키패드 연속 입력 또는 메뉴 네비게이션 중에는 overwriteCommand의 2s pause를 건너뜀
let _keypadActive = false;
export function isKeypadActive(): boolean { return _keypadActive; }

let _navActive = false;
export function setNavActive(active: boolean): void { _navActive = active; }
export function isNavActive(): boolean { return _navActive; }

/** 카드 비밀번호 숫자 키패드 입력 */
export async function enterCardPw(driver: Browser, cardpw: string): Promise<void> {
  _keypadActive = true;
  try {
    for (const digit of cardpw) {
      // ImageView(간편번호) 또는 TextView(카드비번) 모두 대응하도록 클래스 무관 셀렉터 사용
      const key = driver.$(`android=new UiSelector().description("${digit}")`);
      await key.waitForDisplayed({ timeout: 10000 });
      await key.click();
    }
  } finally {
    _keypadActive = false;
  }
}

/** 간편번호 2회 입력 */
export async function enterSimplePin(driver: Browser, pin: string): Promise<void> {
  _keypadActive = true;
  try {
    for (const digit of pin) {
      const key = driver.$(`android=new UiSelector().description("${digit}")`);
      await key.waitForDisplayed({ timeout: 10000 });
      await key.click();
    }
    await driver.pause(500);
    for (const digit of pin) {
      const key = driver.$(`android=new UiSelector().description("${digit}")`);
      await key.waitForDisplayed({ timeout: 10000 });
      await key.click();
    }
  } finally {
    _keypadActive = false;
  }
}

/** 영문/숫자/특수문자 보안키패드(transKeypad)의 특수문자 표기 (content-desc 기준) */
const SECURE_KEYPAD_SPECIAL_CHAR_MAP: Record<string, string> = {
  '!': '느낌표', '@': '골뱅이', '#': '샵', '$': '달러', '%': '퍼센트',
  '^': '캐럿', '&': '앰퍼샌드', '*': '별표', '(': '왼쪽 괄호', ')': '오른쪽 괄호',
  '-': '대시', '_': '밑줄', '=': '이퀄', '+': '플러스',
  '[': '왼쪽 대괄호', ']': '오른쪽 대괄호', '{': '왼쪽 중괄호', '}': '오른쪽 중괄호',
  '\\': '백슬래시', '|': '수직 막대', ';': '세미콜론', ':': '콜론',
  "'": '아포스트로피', '"': '큰 따옴표', ',': '쉼표', '.': '마침표',
  '/': '슬래시', '<': '왼쪽 꺾쇠 괄호', '>': '오른쪽 꺾쇠 괄호',
  '~': '물결 기호', '?': '물음표',
};

/**
 * 영문/숫자/특수문자 조합 보안키패드(transKeypad)에 텍스트를 입력합니다.
 * 대문자는 "대문자 키보드 변경"으로 전환 후 유지되고(caps-lock 방식),
 * 특수문자는 "특수문자변경"으로 별도 레이아웃으로 전환해야 합니다.
 */
async function tapByContentDesc(driver: Browser, desc: string): Promise<void> {
  const key = driver.$(`//*[@content-desc="${desc}"]`);
  await key.waitForDisplayed({ timeout: 10000 });
  await key.click();
}

async function tapByContentDescStartsWith(driver: Browser, prefix: string): Promise<void> {
  const key = driver.$(`//*[starts-with(@content-desc,"${prefix}")]`);
  await key.waitForDisplayed({ timeout: 10000 });
  await key.click();
}

export async function enterSecureKeypadText(driver: Browser, text: string): Promise<void> {
  _keypadActive = true;
  try {
    let mode: 'lower' | 'upper' | 'special' = 'lower';

    for (const ch of text) {
      if (/[0-9]/.test(ch)) {
        if (mode === 'special') {
          await tapByContentDesc(driver, '영문자변경');
          mode = 'lower';
        }
        await tapByContentDesc(driver, ch);
      } else if (/[a-z]/.test(ch)) {
        if (mode === 'special') {
          await tapByContentDesc(driver, '영문자변경');
          mode = 'lower';
        } else if (mode === 'upper') {
          await tapByContentDesc(driver, '소문자 키보드 변경');
          mode = 'lower';
        }
        await tapByContentDescStartsWith(driver, `${ch} `);
      } else if (/[A-Z]/.test(ch)) {
        if (mode === 'special') {
          await tapByContentDesc(driver, '영문자변경');
          mode = 'lower';
        }
        if (mode !== 'upper') {
          await tapByContentDesc(driver, '대문자 키보드 변경');
          mode = 'upper';
        }
        await tapByContentDescStartsWith(driver, `대문자 ${ch} `);
      } else {
        const label = SECURE_KEYPAD_SPECIAL_CHAR_MAP[ch];
        if (!label) throw new Error(`보안키패드에서 처리할 수 없는 문자: "${ch}"`);
        if (mode !== 'special') {
          await tapByContentDesc(driver, '특수문자변경');
          mode = 'special';
        }
        await tapByContentDesc(driver, label);
      }
    }
  } finally {
    _keypadActive = false;
  }
  await tapByContentDesc(driver, '입력완료');
}

/**
 * 홈 화면 우상단 전체메뉴(햄버거) 버튼 클릭
 * 헤더가 ComposeView라 content-desc 미노출 →
 * android.view.View instance(7) = 헤더 내 우상단 버튼
 */
export async function tapMainMenu(driver: Browser): Promise<void> {
  const menuBtn = driver.$('android=new UiSelector().className("android.view.View").instance(7)');
  await menuBtn.waitForDisplayed({ timeout: 10000 });
  await menuBtn.click();
}

/** 생체인증 시스템 팝업 건너뛰기 (삼성 생체인증 팝업) */
export async function skipBiometricPopup(driver: Browser): Promise<void> {
  try {
    const skipBtn = driver.$('id=com.samsung.android.biometrics.app.setting:id/button_negative');
    await skipBtn.waitForDisplayed({ timeout: 10000 });
    await skipBtn.click();
  } catch {}
}

/**
 * 특정 발신번호로부터 수신된 가장 최근 문자에서 인증번호(OTP)를 추출합니다.
 * @param driver ctx.driver
 * @param senderNumber 발신번호 일부 (예: '1234' - 뒷자리만 넣어도 됨)
 * @param otpLength 인증번호 자릿수 (기본 6자리)
 * @param timeoutMs 문자 수신 대기 최대 시간 (ms)
 * @returns 추출된 인증번호 문자열, 못 찾으면 null
 */
export async function getLatestOtpFromSms(
  driver: Browser,
  senderNumber: string,
  otpLength: number = 6,
  timeoutMs: number = 15000
): Promise<string | null> {
  const pollIntervalMs = 1000;
  // 앞뒤로 숫자가 더 이어지면 안 됨 (긴 숫자 중 일부가 잘못 매칭되는 것을 방지)
  const otpRegex = new RegExp(`(?<!\\d)\\d{${otpLength}}(?!\\d)`);

  let otp: string | null = null;

  // SMS 수신까지 걸리는 시간을 감안해 조회 시작 전 10초 대기
  await driver.pause(10000);

  await driver.waitUntil(
    async () => {
      // mobile: shell은 args를 공백으로 이어붙여 실행하므로,
      // 공백이 들어가는 --where/--sort 값은 전달 자체가 깨진다.
      // → 필터/정렬 없이 전체를 가져와 JS에서 처리 (기본적으로 최신순 정렬됨)
      const result = await driver.execute('mobile: shell', {
        command: 'content',
        args: [
          'query',
          '--uri', 'content://sms/inbox',
          '--projection', 'address:date:body',
        ],
      });

      if (!result || typeof result !== 'string' || result.trim() === '') {
        console.log('[OTP] SMS 조회 결과 없음');
        return false;
      }

      // body 안에 실제 줄바꿈이 들어있는 문자(예: "[Web발신]\n[롯데카드] ...")가 있어
      // 단순히 '\n'으로 자르면 한 행이 여러 줄로 쪼개진다.
      // → "Row: N "으로 시작하는 줄만 새 행으로 보고, 나머지는 직전 행에 이어붙인다.
      const rawLines = result.split('\n');
      const rows: string[] = [];
      for (const line of rawLines) {
        if (/^Row: \d+ /.test(line)) {
          rows.push(line);
        } else if (rows.length > 0 && line.trim() !== '') {
          rows[rows.length - 1] += '\n' + line;
        }
      }

      const latestRow = rows.find(r => r.match(/address=([^,]*)/)?.[1]?.includes(senderNumber));
      console.log('[OTP] latestRow:', latestRow);

      if (!latestRow) {
        return false;
      }

      // body= 이후 구간에서만 찾아야 함 (address/date의 숫자가 먼저 매칭되는 것을 방지)
      const bodyText = latestRow.match(/body=([\s\S]*)$/)?.[1] ?? latestRow;
      const match = bodyText.match(otpRegex);

      if (match) {
        otp = match[0];
        console.log('[OTP] 추출된 otp:', otp);
        return true;
      }
      console.log('[OTP] body에서 숫자 매칭 실패:', bodyText);
      return false;
    },
    {
      timeout: timeoutMs,
      interval: pollIntervalMs,
      timeoutMsg: `${timeoutMs}ms 내에 ${senderNumber}로부터 인증번호를 수신하지 못했습니다`,
    }
  );

  console.log('[OTP] getLatestOtpFromSms 최종 반환값:', otp);

  return otp;
}

/**
 * SMS DB에 저장되지 않는(플래시/Class 0 등) 인증번호 문자를 위해,
 * 알림(dumpsys notification)에서 직접 인증번호를 추출합니다.
 * @param driver ctx.driver
 * @param keyword 알림 본문에서 찾을 키워드 (예: '인증번호')
 * @param otpLength 인증번호 자릿수
 * @param timeoutMs 알림 수신 대기 최대 시간 (ms)
 * @returns 추출된 인증번호 문자열, 못 찾으면 null
 */
export async function getLatestOtpFromNotification(
  driver: Browser,
  keyword: string = '인증번호',
  otpLength: number = 6,
  timeoutMs: number = 150000
): Promise<string | null> {
  const pollIntervalMs = 2000;
  const otpRegex = new RegExp(`(?<!\\d)\\d{${otpLength}}(?!\\d)`);

  let otp: string | null = null;

  await driver.waitUntil(
    async () => {
      // 대기 중 화면이 꺼지면 lock_screen_lock_after_timeout 설정에 따라 곧바로 잠겨버려서,
      // 매 폴링마다 깨워서 화면이 꺼지지 않게 함 (이미 켜져 있으면 아무 영향 없음)
      await driver.execute('mobile: shell', {
        command: 'input',
        args: ['keyevent', 'KEYCODE_WAKEUP'],
      });

      const result = await driver.execute('mobile: shell', {
        command: 'dumpsys',
        args: ['notification', '--noredact'],
      });

      if (!result || typeof result !== 'string') return false;

      const idx = result.indexOf(keyword);
      if (idx === -1) return false;

      // 알림 덤프 포맷이 상황에 따라 달라질 수 있어, 키워드 주변 텍스트만 잘라 숫자를 찾음
      const window = result.slice(Math.max(0, idx - 200), idx + 200);
      const match = window.match(otpRegex);

      if (match) {
        otp = match[0];
        console.log('[OTP-Notif] 추출된 otp:', otp, '/ 주변 텍스트:', window.replace(/\s+/g, ' '));
        return true;
      }
      console.log('[OTP-Notif] 키워드는 찾았지만 숫자 매칭 실패:', window.replace(/\s+/g, ' '));
      return false;
    },
    {
      timeout: timeoutMs,
      interval: pollIntervalMs,
      timeoutMsg: `${timeoutMs}ms 내에 알림에서 "${keyword}"를 찾지 못했습니다`,
    }
  );

  return otp;
}