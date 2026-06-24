import { execSync, spawn } from 'child_process';
import path from 'path';

const output = execSync('adb devices').toString();
const devices = output
  .split('\n')
  .slice(1)
  .map(line => line.split('\t'))
  .filter(parts => parts[1]?.trim() === 'device')
  .map(parts => parts[0].trim());

if (!devices.length) {
  console.error('연결된 ADB 디바이스가 없어요.');
  process.exit(1);
}

const testFile = process.argv[2];
if (!testFile) {
  console.error('사용법: node run-all.ts <테스트파일>');
  console.error('예시: node run-all.ts Pay/pay.ts');
  process.exit(1);
}

console.log(`디바이스 ${devices.length}대에서 동시 실행: ${testFile}\n`);

const procs = devices.map(deviceId => {
  const short = deviceId.slice(-8);
  const proc = spawn('node', ['--import', 'tsx/esm', path.resolve(testFile)], {
    cwd: path.dirname(path.resolve(testFile)),
    env: { ...process.env, npm_config_device: deviceId },
    stdio: 'pipe',
  });

  const prefix = (line: string) => `[${short}] ${line}`;

  let buf = '';
  proc.stdout?.on('data', (data: Buffer) => {
    buf += data.toString();
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    lines.forEach(l => console.log(prefix(l)));
  });
  proc.stderr?.on('data', (data: Buffer) => {
    data.toString().split('\n').filter(Boolean).forEach(l => console.error(prefix(l)));
  });

  return new Promise<{ deviceId: string; code: number }>(resolve => {
    proc.on('close', code => {
      if (buf) console.log(prefix(buf));
      resolve({ deviceId, code: code ?? 1 });
    });
  });
});

const results = await Promise.all(procs);

console.log('\n========== 결과 ==========');
results.forEach(({ deviceId, code }) => {
  const status = code === 0 ? '✓ 성공' : '✗ 실패';
  console.log(`${status}  ${deviceId}`);
});

const failed = results.filter(r => r.code !== 0);
process.exit(failed.length ? 1 : 0);
