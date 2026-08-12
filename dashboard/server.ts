import express from 'express';
import { spawn } from 'child_process';
import { readdir } from 'fs/promises';
import { writeFileSync, unlinkSync } from 'fs';
import { join, dirname } from 'path';
import { tmpdir } from 'os';
import { fileURLToPath } from 'url';
import ExcelJS from 'exceljs';
import { existsSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const PORT = 3000;
const app = express();
app.use(express.json());

const SCRIPTS: Record<string, { name: string; cmd: string[] }> = {
  'test:login': {
    name: '앱 로그인',
    cmd: ['node', '--import', 'tsx/esm', 'login/login_test.ts'],
  },
  'test:credit-card': {
    name: '신용카드 신청',
    cmd: ['node', '--import', 'tsx/esm', 'credit-card/credit_card_test.ts'],
  },
  'test:pay': {
    name: 'Pay 결제',
    cmd: ['node', '--import', 'tsx/esm', 'Pay/pay.ts'],
  },
  'naver-shopping': {
    name: '네이버 쇼핑',
    cmd: ['node', '--import', 'tsx/esm', 'Pay/naver-shopping.ts'],
  },
  '로그인테스트': {
    name: '로그인테스트',
    cmd: ['node', '--import', 'tsx/esm', 'login/login.ts'],
  },
  'test:menu': {
    name: '전체메뉴 (전체)',
    cmd: ['node', '--import', 'tsx/esm', 'menu/menu_test.ts'],
  },
  'test:menu:card': {
    name: '전체메뉴 - 카드 탭',
    cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|카드 탭', 'menu/menu_test.ts'],
  },
  'test:menu:finance': {
    name: '전체메뉴 - 금융 탭',
    cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|금융 탭', 'menu/menu_test.ts'],
  },
  'test:menu:benefits': {
    name: '전체메뉴 - 혜택 탭',
    cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|혜택 탭', 'menu/menu_test.ts'],
  },
  'test:menu:social': {
    name: '전체메뉴 - 사회공헌 탭',
    cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|사회공헌 탭', 'menu/menu_test.ts'],
  },
  'test:menu:mystore': {
    name: '전체메뉴 - 내 가게 탭',
    cmd: ['node', '--import', 'tsx/esm', '--test-name-pattern', '전체메뉴 진입|내 가게 탭', 'menu/menu_test.ts'],
  },
};

type Run = {
  scriptId: string;
  logs: string[];
  done: boolean;
  exitCode: number | null;
  startedAt: number;
  proc?: import('child_process').ChildProcess;
};

const runs = new Map<string, Run>();

app.get('/', (_req, res) => {
  res.sendFile(join(__dirname, 'index.html'));
});

app.get('/api/scripts', (_req, res) => {
  res.json(
    Object.entries(SCRIPTS).map(([id, s]) => ({ id, name: s.name }))
  );
});

app.post('/api/run/:scriptId', (req, res) => {
  const { scriptId } = req.params;
  const script = SCRIPTS[scriptId];
  if (!script) {
    res.status(404).json({ error: 'Unknown script' });
    return;
  }

  const runId = `${scriptId}-${Date.now()}`;
  const run: Run = { scriptId, logs: [], done: false, exitCode: null, startedAt: Date.now() };
  runs.set(runId, run);

  const { name = '', birth = '', sex = '', cardpw = '', pw = '', mobile = '' } = req.body ?? {};

  // 사용자 정보를 임시 파일에 저장해서 자식 프로세스에 전달
  const userInfoFile = join(tmpdir(), `qa-user-${runId}.json`);
  writeFileSync(userInfoFile, JSON.stringify({ name, birth, sex, cardpw, pw, mobile }));

  const env = { ...process.env, USER_INFO_FILE: userInfoFile };
  const proc = spawn(script.cmd[0], script.cmd.slice(1), { cwd: ROOT, env });
  run.proc = proc;

  proc.stdout.on('data', (data: Buffer) => run.logs.push(data.toString()));
  proc.stderr.on('data', (data: Buffer) => run.logs.push(data.toString()));
  proc.on('close', (code) => {
    run.done = true;
    run.exitCode = code;
    try { unlinkSync(userInfoFile); } catch {}
    setTimeout(() => runs.delete(runId), 10 * 60 * 1000);
  });

  res.json({ runId });
});

app.delete('/api/run/:runId', (req, res) => {
  const run = runs.get(req.params.runId);
  if (!run) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  runs.delete(req.params.runId);
  res.json({ ok: true });
});

app.post('/api/stop/:runId', (req, res) => {
  const run = runs.get(req.params.runId);
  if (!run) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  if (run.proc && !run.done) {
    run.proc.kill('SIGTERM');
  }
  res.json({ ok: true });
});

// SSE: streams logs for a given runId
app.get('/api/stream/:runId', (req, res) => {
  const run = runs.get(req.params.runId);
  if (!run) {
    res.status(404).end();
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  let idx = 0;

  const flush = () => {
    while (idx < run.logs.length) {
      const text = run.logs[idx++];
      res.write(`data: ${JSON.stringify({ type: 'log', text })}\n\n`);
    }
    if (run.done) {
      res.write(`data: ${JSON.stringify({ type: 'done', exitCode: run.exitCode })}\n\n`);
      clearInterval(timer);
      res.end();
    }
  };

  const timer = setInterval(flush, 150);
  flush();

  req.on('close', () => clearInterval(timer));
});

const REPORTER_DIR = join(ROOT, 'reporter');

function parseArtifact(filename: string) {
  const m = filename.match(/^(.+)_(\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2})\.png$/);
  if (!m) return { scenario: filename.replace(/\.png$/, ''), timestamp: '' };
  const scenario = m[1].replace(/_/g, ' ').trim();
  const timestamp = m[2].replace('_', ' ').replace(/-(\d{2})-(\d{2})$/, ':$1:$2') + ' KST';
  return { scenario, timestamp };
}

// reporter/{suite}/failures/*.png 전체 집계
app.get('/api/artifacts', async (_req, res) => {
  try {
    const suites = await readdir(REPORTER_DIR).catch(() => [] as string[]);
    const all: object[] = [];
    for (const suite of suites) {
      const failDir = join(REPORTER_DIR, suite, 'failures');
      const files = await readdir(failDir).catch(() => [] as string[]);
      for (const f of files) {
        if (!f.endsWith('.png')) continue;
        const logFile = f.replace(/\.png$/, '.log');
        const hasLog  = existsSync(join(failDir, logFile));
        all.push({
          name: f,
          suite,
          url: `/reporter/${encodeURIComponent(suite)}/failures/${encodeURIComponent(f)}`,
          logUrl: hasLog ? `/reporter/${encodeURIComponent(suite)}/failures/${encodeURIComponent(logFile)}` : null,
          ...parseArtifact(f),
        });
      }
    }
    const sorted = (all as any[])
      .sort((a, b) => b.name.localeCompare(a.name))
      .slice(0, 50)
      .map((item, i) => ({ idx: i + 1, ...item }));
    res.json(sorted);
  } catch {
    res.json([]);
  }
});

app.get('/reporter/:suite/failures/:filename', (req, res) => {
  const file = join(REPORTER_DIR,
    decodeURIComponent(req.params.suite),
    'failures',
    decodeURIComponent(req.params.filename));
  if (req.params.filename.endsWith('.log'))
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.sendFile(file);
});

app.delete('/api/artifacts/:suite/:filename', async (req, res) => {
  const { unlink } = await import('fs/promises');
  const dir = join(REPORTER_DIR, decodeURIComponent(req.params.suite), 'failures');
  const file = join(dir, decodeURIComponent(req.params.filename));
  try {
    await unlink(file);
    await unlink(file.replace(/\.png$/, '.log')).catch(() => {});
    res.json({ ok: true });
  } catch {
    res.status(404).json({ error: 'File not found' });
  }
});

// reporter 파일 단건 삭제 (screenshots / failures 공용)
app.delete('/api/reporter/:suite/:type/:filename', async (req, res) => {
  const { unlink } = await import('fs/promises');
  const { suite, type, filename } = req.params;
  if (type !== 'screenshots' && type !== 'failures') {
    res.status(400).json({ error: 'Invalid type' }); return;
  }
  const file = join(REPORTER_DIR, decodeURIComponent(suite), type, decodeURIComponent(filename));
  try {
    await unlink(file);
    await unlink(file.replace(/\.png$/, '.log')).catch(() => {});
    res.json({ ok: true });
  } catch {
    res.status(404).json({ error: 'File not found' });
  }
});

// ── Reporter ──────────────────────────────────────────────────

function parseMenuScreenshot(filename: string) {
  const m = filename.match(/^menu_(.+)_(\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2})\.png$/);
  if (!m) return null;
  const labelPart = m[1];
  const timestamp = m[2].replace('_', ' ').replace(/-(\d{2})-(\d{2})$/, ':$1:$2') + ' KST';
  const sep = labelPart.indexOf('_');
  if (sep === -1) return null;
  const tab = labelPart.slice(0, sep);
  const item = labelPart.slice(sep + 1).replace(/_/g, ' ');
  return { tab, item, timestamp, filename };
}

// reporter/*/screenshots + reporter/*/failures 통합
app.get('/api/reporter', async (_req, res) => {
  try {
    const suites = await readdir(REPORTER_DIR).catch(() => [] as string[]);
    const all: any[] = [];

    for (const suite of suites) {
      // screenshots
      const ssDir   = join(REPORTER_DIR, suite, 'screenshots');
      const ssFiles = await readdir(ssDir).catch(() => [] as string[]);
      for (const f of ssFiles.filter(f => f.endsWith('.png'))) {
        const menuP = parseMenuScreenshot(f);
        const item  = menuP ? `${menuP.tab} › ${menuP.item}` : parseArtifact(f).scenario;
        const timestamp = menuP ? menuP.timestamp : parseArtifact(f).timestamp;
        const logFile = f.replace(/\.png$/, '.log');
        const logUrl  = existsSync(join(ssDir, logFile))
          ? `/reporter/${encodeURIComponent(suite)}/screenshots/${encodeURIComponent(logFile)}`
          : null;
        all.push({ suite, type: 'screenshot', item, result: '완료', timestamp, filename: f,
          url: `/reporter/${encodeURIComponent(suite)}/screenshots/${encodeURIComponent(f)}`, logUrl });
      }
      // failures
      const failDir   = join(REPORTER_DIR, suite, 'failures');
      const failFiles = await readdir(failDir).catch(() => [] as string[]);
      for (const f of failFiles.filter(f => f.endsWith('.png'))) {
        const p = parseArtifact(f);
        const logFile = f.replace(/\.png$/, '.log');
        const logUrl  = existsSync(join(failDir, logFile))
          ? `/reporter/${encodeURIComponent(suite)}/failures/${encodeURIComponent(logFile)}`
          : null;
        all.push({ suite, type: 'failure', item: p.scenario, result: 'FAIL',
          timestamp: p.timestamp, filename: f,
          url: `/reporter/${encodeURIComponent(suite)}/failures/${encodeURIComponent(f)}`, logUrl });
      }
    }

    const sorted = all
      .sort((a, b) => {
        const ta = a.timestamp.replace(' KST', '') || '9999-99-99';
        const tb = b.timestamp.replace(' KST', '') || '9999-99-99';
        return ta < tb ? -1 : ta > tb ? 1 : 0;
      })
      .map((item, i) => ({ idx: i + 1, ...item }));
    res.json(sorted);
  } catch {
    res.json([]);
  }
});

app.get('/reporter/:suite/screenshots/:filename', (req, res) => {
  const file = join(REPORTER_DIR,
    decodeURIComponent(req.params.suite),
    'screenshots',
    decodeURIComponent(req.params.filename));
  if (req.params.filename.endsWith('.log'))
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.sendFile(file);
});

app.get('/api/artifacts-report.xlsx', async (_req, res) => {
  const suites = await readdir(REPORTER_DIR).catch(() => [] as string[]);
  const items: any[] = [];

  for (const suite of suites) {
    const failDir   = join(REPORTER_DIR, suite, 'failures');
    const failFiles = await readdir(failDir).catch(() => [] as string[]);
    for (const f of failFiles.filter(f => f.endsWith('.png'))) {
      const p = parseArtifact(f);
      items.push({ suite, item: p.scenario, result: 'FAIL', timestamp: p.timestamp,
        filename: f, filePath: join(failDir, f) });
    }
  }
  items.sort((a, b) => {
    const ta = a.timestamp.replace(' KST', '') || '9999-99-99';
    const tb = b.timestamp.replace(' KST', '') || '9999-99-99';
    return ta < tb ? -1 : ta > tb ? 1 : 0;
  });

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Fail 결과');
  ws.columns = [
    { header: '순번',      key: 'idx',       width: 6  },
    { header: '테스트',    key: 'suite',      width: 12 },
    { header: '항목명',    key: 'item',       width: 28 },
    { header: '결과',      key: 'result',     width: 8  },
    { header: '타임스탬프', key: 'timestamp',  width: 26 },
    { header: '스크린샷',  key: 'img',        width: 14 },
  ];
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).height = 18;

  for (const [i, item] of items.entries()) {
    const row = ws.addRow({ idx: i + 1, suite: item.suite, item: item.item, result: item.result, timestamp: item.timestamp });
    row.height = 120;
    row.alignment = { vertical: 'middle' };
    if (existsSync(item.filePath)) {
      const imageId = wb.addImage({ filename: item.filePath, extension: 'png' });
      ws.addImage(imageId, { tl: { col: 5, row: row.number - 1 }, ext: { width: 80, height: 160 } });
    }
  }

  const buf = await wb.xlsx.writeBuffer();
  res.setHeader('Content-Disposition', 'attachment; filename="artifacts-report.xlsx"');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
});

app.get('/api/reporter-report.xlsx', async (_req, res) => {
  const suites = await readdir(REPORTER_DIR).catch(() => [] as string[]);
  const items: any[] = [];

  for (const suite of suites) {
    const ssFiles = await readdir(join(REPORTER_DIR, suite, 'screenshots')).catch(() => [] as string[]);
    for (const f of ssFiles.filter(f => f.endsWith('.png'))) {
      const menuP = parseMenuScreenshot(f);
      const item = menuP ? `${menuP.tab} › ${menuP.item}` : parseArtifact(f).scenario;
      const timestamp = menuP ? menuP.timestamp : parseArtifact(f).timestamp;
      items.push({ suite, type: 'screenshot', item, result: '완료', timestamp, filename: f, filePath: join(REPORTER_DIR, suite, 'screenshots', f) });
    }
    const failFiles = await readdir(join(REPORTER_DIR, suite, 'failures')).catch(() => [] as string[]);
    for (const f of failFiles.filter(f => f.endsWith('.png'))) {
      const p = parseArtifact(f);
      items.push({ suite, type: 'failure', item: p.scenario, result: 'FAIL', timestamp: p.timestamp, filename: f, filePath: join(REPORTER_DIR, suite, 'failures', f) });
    }
  }
  items.sort((a, b) => {
    const ta = a.timestamp.replace(' KST', '') || '9999-99-99';
    const tb = b.timestamp.replace(' KST', '') || '9999-99-99';
    return ta < tb ? -1 : ta > tb ? 1 : 0;
  });

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('리포터');
  ws.columns = [
    { header: '순번',      key: 'idx',       width: 6  },
    { header: '테스트',    key: 'suite',      width: 12 },
    { header: '항목명',    key: 'item',       width: 28 },
    { header: '결과',      key: 'result',     width: 8  },
    { header: '타임스탬프', key: 'timestamp',  width: 26 },
    { header: '스크린샷',  key: 'img',        width: 14 },
  ];
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).height = 18;

  for (const [i, item] of items.entries()) {
    const row = ws.addRow({ idx: i + 1, suite: item.suite, item: item.item, result: item.result, timestamp: item.timestamp });
    row.height = 120;
    row.alignment = { vertical: 'middle' };
    if (existsSync(item.filePath)) {
      const imageId = wb.addImage({ filename: item.filePath, extension: 'png' });
      ws.addImage(imageId, { tl: { col: 5, row: row.number - 1 }, ext: { width: 80, height: 160 } });
    }
  }

  const buf = await wb.xlsx.writeBuffer();
  res.setHeader('Content-Disposition', 'attachment; filename="reporter-report.xlsx"');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
});


app.listen(PORT, () => {
  console.log(`\n  QA 대시보드: http://localhost:${PORT}\n`);
});
