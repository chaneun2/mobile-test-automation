import { createInterface } from 'readline';
import { execSync } from 'child_process';
import { ensureAppium, isKeypadActive, isNavActive } from './00.Common/common.js';
import { mkdirSync, writeFileSync, readdirSync, unlinkSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { before, after, beforeEach, afterEach, test } from 'node:test';
import { remote, Browser } from 'webdriverio';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── 테스트별 실행 로그 캡처 ────────────────────────────────────────
const _logBuf: string[] = [];
const _origLog   = console.log.bind(console);
const _origError = console.error.bind(console);
const _origWarn  = console.warn.bind(console);
console.log   = (...a: any[]) => { _logBuf.push(a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')); _origLog(...a); };
console.error = (...a: any[]) => { _logBuf.push('[ERR] ' + a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')); _origError(...a); };
console.warn  = (...a: any[]) => { _logBuf.push('[WARN] ' + a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')); _origWarn(...a); };

export function flushLogs(): string {
  const content = _logBuf.join('\n');
  _logBuf.length = 0;
  return content;
}

export const ARTIFACTS_DIR = join(__dirname, 'failure_artifacts'); // legacy

let _deviceId: string | null = null;

export async function getDeviceId(): Promise<string> {
  if (_deviceId) return _deviceId;

  const output = execSync('adb devices').toString();
  const devices = output
    .split('\n')
    .slice(1)
    .map(line => line.split('\t'))
    .filter(parts => parts[1]?.trim() === 'device')
    .map(parts => parts[0].trim());

  if (devices.length === 0) throw new Error('연결된 ADB 디바이스가 없어요.');

  if (devices.length === 1) {
    _deviceId = devices[0];
    console.log(`디바이스 자동 선택: ${_deviceId}`);
    return _deviceId;
  }

  console.log('\n여러 디바이스가 연결돼 있어요:');
  devices.forEach((d, i) => console.log(`  ${i + 1}) ${d}`));

  _deviceId = await new Promise(resolve => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    rl.question('\n번호를 선택해주세요: ', answer => {
      rl.close();
      const idx = parseInt(answer, 10) - 1;
      const selected = devices[Math.max(0, Math.min(idx, devices.length - 1))];
      console.log(`선택됨: ${selected}\n`);
      resolve(selected);
    });
  });

  return _deviceId!;
}


export async function createDriver(): Promise<Browser> {
  const deviceId = await getDeviceId();
  const driver = await remote({
    hostname: 'localhost',
    port: 4723,
    logLevel: 'error',
    // waitFor* 계열(waitForDisplayed 등)의 기본 타임아웃: 10s, 폴링 간격: 500ms
    waitforTimeout: 10000,
    waitforInterval: 500,
    capabilities: {
      platformName: 'Android',
      'appium:deviceName': deviceId,
      'appium:automationName': 'UiAutomator2',
      'appium:noReset': true,
      // driver.pause()처럼 서버에 명령을 안 보내는 대기가 길면 기본 60초 만에 세션이 끊기므로 늘려줌
      'appium:newCommandTimeout': 600,
    },
  });

  // 화면 전환·애니메이션 미완료 상태에서 클릭되는 문제 방지
  // 키패드 연속 입력(enterCardPw, enterSimplePin 등) 중에는 pause 없이 바로 클릭
  (driver as any).overwriteCommand('click', async function(this: any, origFn: any) {
    if (!isKeypadActive() && !isNavActive()) {
      await driver.pause(2000);
    }
    return origFn.call(this);
  }, true);

  return driver;
}

function kstTimestamp() {
  const d = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-');
}

/**
 * useDriver(suite)
 *
 * 각 테스트 파일에서 호출하여 WebdriverIO 세션 + 스크린샷/영상 저장 기능을 제공합니다.
 *
 * [스크린샷 저장 규칙]
 *   - PASS: afterEach에서 자동으로 captureSuccess 호출
 *           → reporter/{suite}/screenshots/{TC명}_{시각}.png
 *   - FAIL: 테스트 catch 블록에서 captureFailure(t.name) 직접 호출
 *           → reporter/{suite}/failures/{TC명}_{시각}.png + .mp4 + .log
 *
 * [reporter 폴더 구조]
 *   reporter/
 *     Log_01/          ← 로그인 TC 1개
 *       screenshots/   ← PASS 스크린샷
 *       failures/      ← FAIL 스크린샷 + 영상
 *     Menu_01/         ← 메뉴 TC 1개
 *       screenshots/
 *       failures/
 */
export function useDriver(suite = 'general', options: { noReset?: boolean } = {}) {
  // 스크린샷/실패 저장 폴더 — 모듈 로드 시점에 생성 (폴더 존재 = 해당 TC 실행됨으로 판단)
  const failuresDir    = join(__dirname, 'reporter', suite, 'failures');
  const screenshotsDir = join(__dirname, 'reporter', suite, 'screenshots');
  mkdirSync(failuresDir, { recursive: true });
  mkdirSync(screenshotsDir, { recursive: true });

  const ctx = { driver: null as unknown as Browser };
  // captureFailure/captureSuccess 호출 여부 추적 — afterEach 중복 호출 방지
  let failureCaptured = false;
  let successCaptured = false;

  before(async () => {
    await ensureAppium();
    ctx.driver = await createDriver();
  });

  after(async () => {
    try {
      await ctx.driver?.deleteSession();
    } catch (err) {
      // 긴 대기(driver.pause) 이후 커넥션이 끊겨 세션 정리 요청만 실패하는 경우가 있어 무시
      console.warn('[after] deleteSession 실패(무시):', err);
    }
  });

  beforeEach(async () => {
    failureCaptured = false; // 매 TC 시작 시 초기화
    successCaptured = false;
    if (!options.noReset) {
      // noReset: false(기본)이면 매 테스트 전 앱 종료 → 독립 실행 보장
      try { await ctx.driver.terminateApp('com.lcacApp'); } catch {}
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);
    }
    // 화면 녹화 시작 (FAIL 시 영상 저장에 사용)
    await ctx.driver.startRecordingScreen({
      videoSize: '1080x1920',
      timeLimit: '360',
      bitRate: 3000000,
    });
  });

  afterEach(async (t) => {
    // FAIL도 아니고 이미 captureSuccess도 호출하지 않은 경우에만 PASS 스크린샷 자동 저장
    if (!failureCaptured && !successCaptured) {
      try { await captureSuccess(t.name); } catch (e) { _origLog(`[afterEach] 스크린샷 실패: ${e}`); }
    }
    // 화면 녹화 종료 (FAIL 시 captureFailure에서 이미 종료했을 수 있으므로 오류 무시)
    try { await ctx.driver.stopRecordingScreen(); } catch {}
  });

  // driver.takeScreenshot()이 불가한 경우(앱 종료 후 instrumentation 크래시 등) ADB로 대체
  async function adbScreencap(destPath: string): Promise<boolean> {
    try {
      const deviceId = await getDeviceId();
      const pngBuffer = execSync(`adb -s ${deviceId} exec-out screencap -p`, { timeout: 10000 });
      writeFileSync(destPath, pngBuffer);
      return true;
    } catch {
      return false;
    }
  }

  // PASS 스크린샷 저장 → reporter/{suite}/screenshots/
  async function captureSuccess(testName: string) {
    successCaptured = true; // afterEach의 중복 captureSuccess 호출 억제
    await ctx.driver.pause(2000).catch(() => {}); // 화면 안정화 대기 (driver 죽어도 무시)
    const ts = kstTimestamp();
    const safeName = testName.replace(/[\s/·()\[\]]+/g, '_');
    const logs = flushLogs();
    const pngPath = join(screenshotsDir, `${safeName}_${ts}.png`);
    try {
      const screenshot = await ctx.driver.takeScreenshot();
      writeFileSync(pngPath, screenshot, 'base64');
    } catch {
      // instrumentation 크래시(앱 종료 등) 시 ADB screencap으로 폴백
      await adbScreencap(pngPath);
    }
    writeFileSync(join(screenshotsDir, `${safeName}_${ts}.log`), logs);
    _origLog(`[PASS] reporter/${suite}/screenshots/${safeName}_${ts}.png`);
  }

  // FAIL 스크린샷 + 영상 저장 → reporter/{suite}/failures/
  // 테스트 catch 블록에서 직접 호출: await captureFailure(t.name)
  async function captureFailure(testName: string) {
    failureCaptured = true; // afterEach의 captureSuccess 호출 억제
    const ts = kstTimestamp();
    const safeName = testName.replace(/[\s/·()\[\]]+/g, '_');
    const logs = flushLogs();
    const pngPath = join(failuresDir, `${safeName}_${ts}.png`);

    try {
      const screenshot = await ctx.driver.takeScreenshot();
      writeFileSync(pngPath, screenshot, 'base64');
      _origLog(`[FAIL] 스크린샷 저장: reporter/${suite}/failures/${safeName}_${ts}.png`);
    } catch (ssErr) {
      _origError(`[FAIL] 스크린샷 실패 (${testName}):`, ssErr);
      // instrumentation 크래시 시 ADB screencap으로 폴백
      if (await adbScreencap(pngPath)) {
        _origLog(`[FAIL] ADB 스크린샷 저장: reporter/${suite}/failures/${safeName}_${ts}.png`);
      }
    }

    try {
      const video = await ctx.driver.stopRecordingScreen();
      writeFileSync(join(failuresDir, `${safeName}_${ts}.mp4`), Buffer.from(video, 'base64'));
      _origLog(`[FAIL] 영상 저장: reporter/${suite}/failures/${safeName}_${ts}.mp4`);
    } catch (vidErr) {
      _origError(`[FAIL] 영상 저장 실패 (${testName}):`, vidErr);
    }

    writeFileSync(join(failuresDir, `${safeName}_${ts}.log`), logs);
    _origLog(`[FAIL] reporter/${suite}/failures/${safeName}_${ts}`);
  }

  // 1회 재시도 지원 — 실패 시 실패 아티팩트 삭제 후 재시도, 성공 시 PASS
  function retryTest(name: string, fn: (t: any) => Promise<void>) {
    test(name, async (t) => {
      try {
        await fn(t);
      } catch {
        _origLog(`\n[재시도] "${name}" 1차 실패 → 재시도`);
        // 1차 실패 아티팩트 삭제 (재시도 성공 시 PASS로 남기기 위해)
        try {
          for (const f of readdirSync(failuresDir)) unlinkSync(join(failuresDir, f));
        } catch {}
        failureCaptured = false;
        successCaptured = false;
        // 녹화 중지 + 앱 재시작 (실패 직후 불안정한 상태 초기화)
        try { await ctx.driver.stopRecordingScreen(); } catch {}
        try { await ctx.driver.terminateApp('com.lcacApp'); } catch {}
        await ctx.driver.pause(500);
        await ctx.driver.activateApp('com.lcacApp');
        await ctx.driver.pause(2000);
        // 녹화 재시작
        await ctx.driver.startRecordingScreen({ videoSize: '1080x1920', timeLimit: '360', bitRate: 3000000 });
        // 재시도 — 실패 시 에러 전파 → FAIL
        await fn(t);
      }
    });
  }

  return { ctx, captureSuccess, captureFailure, retryTest };
}
