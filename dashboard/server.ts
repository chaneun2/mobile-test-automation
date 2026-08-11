import express from 'express';
import { spawn } from 'child_process';
import { readdir } from 'fs/promises';
import { writeFileSync, unlinkSync } from 'fs';
import { join, dirname } from 'path';
import { tmpdir } from 'os';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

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
};

type Run = {
  scriptId: string;
  logs: string[];
  done: boolean;
  exitCode: number | null;
  startedAt: number;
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

// List recent failure artifact images
app.get('/api/artifacts', async (_req, res) => {
  const dir = join(ROOT, 'failure_artifacts');
  try {
    const files = await readdir(dir);
    const images = files
      .filter((f) => f.endsWith('.png'))
      .reverse()
      .slice(0, 30)
      .map((f) => ({ name: f, url: `/artifacts/${encodeURIComponent(f)}` }));
    res.json(images);
  } catch {
    res.json([]);
  }
});

app.get('/artifacts/:filename', (req, res) => {
  const file = join(ROOT, 'failure_artifacts', decodeURIComponent(req.params.filename));
  res.sendFile(file);
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`\n  QA 대시보드: http://localhost:${PORT}\n`);
});
