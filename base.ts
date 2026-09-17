import { createInterface } from 'readline';
import { execSync } from 'child_process';
import { ensureAppium } from './00.Common/common.js';
import { mkdirSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { before, after, beforeEach, afterEach } from 'node:test';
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
  return remote({
    hostname: 'localhost',
    port: 4723,
    logLevel: 'error',
    capabilities: {
      platformName: 'Android',
      'appium:deviceName': deviceId,
      'appium:automationName': 'UiAutomator2',
      'appium:noReset': true,
      // driver.pause()처럼 서버에 명령을 안 보내는 대기가 길면 기본 60초 만에 세션이 끊기므로 늘려줌
      'appium:newCommandTimeout': 600,
    },
  });
}

function kstTimestamp() {
  const d = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-');
}

export function useDriver(suite = 'general', options: { noReset?: boolean } = {}) {
  const failuresDir    = join(__dirname, 'reporter', suite, 'failures');
  const screenshotsDir = join(__dirname, 'reporter', suite, 'screenshots');
  mkdirSync(failuresDir, { recursive: true });
  mkdirSync(screenshotsDir, { recursive: true });

  const ctx = { driver: null as unknown as Browser };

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
    if (!options.noReset) {
      // noReset: false(기본)이면 매 테스트 전 앱 종료 → 독립 실행 보장
      try { await ctx.driver.terminateApp('com.lcacApp'); } catch {}
      await ctx.driver.pause(500);
    }
    await ctx.driver.startRecordingScreen({
      videoSize: '1080x1920',
      timeLimit: '360',
      bitRate: 3000000,
    });
  });

  afterEach(async () => {
    await ctx.driver.stopRecordingScreen();
  });

  async function captureSuccess(testName: string) {
    await ctx.driver.pause(2000);
    const ts = kstTimestamp();
    const safeName = testName.replace(/[\s/·()\[\]]+/g, '_');
    const logs = flushLogs();
    const screenshot = await ctx.driver.takeScreenshot();
    writeFileSync(join(screenshotsDir, `${safeName}_${ts}.png`), screenshot, 'base64');
    writeFileSync(join(screenshotsDir, `${safeName}_${ts}.log`), logs);
    _origLog(`[PASS] reporter/${suite}/screenshots/${safeName}_${ts}.png`);
  }

  async function captureFailure(testName: string) {
    const ts = kstTimestamp();
    const safeName = testName.replace(/[\s/·()\[\]]+/g, '_');
    const logs = flushLogs();

    try {
      const screenshot = await ctx.driver.takeScreenshot();
      writeFileSync(join(failuresDir, `${safeName}_${ts}.png`), screenshot, 'base64');
      _origLog(`[FAIL] 스크린샷 저장: reporter/${suite}/failures/${safeName}_${ts}.png`);
    } catch (ssErr) {
      _origError(`[FAIL] 스크린샷 실패 (${testName}):`, ssErr);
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

  return { ctx, captureSuccess, captureFailure };
}
