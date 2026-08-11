import { createInterface } from 'readline';
import { execSync } from 'child_process';
import { mkdirSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { before, after, beforeEach, afterEach } from 'node:test';
import { remote, Browser } from 'webdriverio';

const __dirname = dirname(fileURLToPath(import.meta.url));

export const ARTIFACTS_DIR = join(__dirname, 'failure_artifacts');
mkdirSync(ARTIFACTS_DIR, { recursive: true });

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
      
    },
   
  });
}

export function useDriver(setup?: () => Promise<void>) {
  const ctx = { driver: null as unknown as Browser };

  before(async () => {
    if (setup) await setup();
    ctx.driver = await createDriver();
  });

  after(async () => {
    await ctx.driver?.deleteSession();
  });

  beforeEach(async () => {
    await ctx.driver.startRecordingScreen({
      videoSize: '1080x1920',
      timeLimit: '180',
      bitRate: 3000000,
    });
  });

  afterEach(async () => {
    await ctx.driver.stopRecordingScreen();
  });

  async function captureFailure(testName: string) {
    const ts = new Date().toISOString().replace(/[:.]/g, '-');

    const screenshot = await ctx.driver.takeScreenshot();
    writeFileSync(join(ARTIFACTS_DIR, `${testName}_${ts}.png`), screenshot, 'base64');

    const video = await ctx.driver.stopRecordingScreen();
    writeFileSync(join(ARTIFACTS_DIR, `${testName}_${ts}.mp4`), Buffer.from(video, 'base64'));

    console.log(`[FAIL] artifacts saved: ${testName}_${ts}`);
  }

  return { ctx, captureFailure };
}
