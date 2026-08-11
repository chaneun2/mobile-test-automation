import { createInterface } from 'readline';

function ask(rl: ReturnType<typeof createInterface>, question: string): Promise<string> {
  return new Promise(resolve => rl.question(question, answer => resolve(answer.trim())));
}

export async function getUserInfo() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const name   = await ask(rl, '이름을 입력하세요: ');
  const birth  = await ask(rl, '생년월일 6자리를 입력하세요 (예: 900101): ');
  const cardpw = await ask(rl, '카드비밀번호를 입력하세요: ');
  const pw     = await ask(rl, '간편 번호를 입력하세요: ');
  rl.close();
  return { name, birth, cardpw, pw };
}
