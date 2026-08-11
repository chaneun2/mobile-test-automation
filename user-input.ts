import { createInterface } from 'readline';
import { readFileSync } from 'fs';

const CARRIERS: Record<string, string> = {
  '1': 'SKT', '2': 'KT', '3': 'LG U+',
  '4': 'SKT 알뜰폰', '5': 'KT알뜰폰', '6': 'LG U+ 알뜰폰',
};

function ask(rl: ReturnType<typeof createInterface>, question: string): Promise<string> {
  return new Promise(resolve => rl.question(question, answer => resolve(answer.trim())));
}

export async function getUserInfo() {
  // 대시보드에서 실행한 경우 임시 파일로 전달됨
  const infoFile = process.env.USER_INFO_FILE;
  if (infoFile) {
    const data = JSON.parse(readFileSync(infoFile, 'utf8'));
    return {
      name:   data.name   ?? '',
      birth:  data.birth  ?? '',
      sex:    data.sex    ?? '',
      cardpw: data.cardpw ?? '',
      pw:     data.pw     ?? '',
      mobile: data.mobile ?? '',
    };
  }

  // 터미널에서 직접 실행한 경우 readline으로 입력
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const name   = await ask(rl, '이름을 입력하세요: ');
  const birth  = await ask(rl, '생년월일 6자리를 입력하세요 (예: 900101): ');
  const sex    = await ask(rl, '성별 입력 (남:1, 여:2): ');
  const cardpw = await ask(rl, '카드비밀번호를 입력하세요: ');
  const pw     = await ask(rl, '간편 번호를 입력하세요: ');
  const mobileNum = await ask(rl, '통신사를 선택하세요\n  1. SKT\n  2. KT\n  3. LG U+\n  4. SKT 알뜰폰\n  5. KT알뜰폰\n  6. LG U+ 알뜰폰\n번호 입력: ');
  const mobile = CARRIERS[mobileNum] ?? mobileNum;
  rl.close();
  return { name, birth, sex, cardpw, pw, mobile };
}
