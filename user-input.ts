import { createInterface } from 'readline';
import { readFileSync } from 'fs';

const CARRIERS: Record<string, string> = {
  '1': 'SKT', '2': 'KT', '3': 'LG U+',
  '4': 'SKT 알뜰폰', '5': 'KT 알뜰폰', '6': 'LG U+ 알뜰폰',
};

function ask(rl: ReturnType<typeof createInterface>, question: string): Promise<string> {
  return new Promise(resolve => rl.question(question, answer => resolve(answer.trim())));
}

export async function getUserInfo() {
  const infoFile = process.env.USER_INFO_FILE;
  if (infoFile) {
    const data = JSON.parse(readFileSync(infoFile, 'utf8'));
    return {
      name:   data.name   ?? '',
      birth:  data.birth  ?? '',
      sex:    data.sex    ?? '',
      cardpw: data.cardpw ?? '',
      pw:     data.pw     ?? '',
      pw2:    data.pw2    ?? '',
      mobile: data.mobile ?? '',
      cardno: data.cardno ?? '',
      expiry: data.expiry ?? '',
      cvc:    data.cvc    ?? '',
      phone:  data.phone  ?? '',
      jumin:  data.jumin  ?? '',
      userid: data.userid ?? '',
      userpw: data.userpw ?? '',
      userpw2: data.userpw2 ?? '',
    };
  }

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const name      = await ask(rl, '이름: ');
  const birth     = await ask(rl, '생년월일 6자리 (예: 900101): ');
  const sex       = await ask(rl, '성별 (남:1, 여:2): ');
  const cardpw    = await ask(rl, '카드 비밀번호: ');
  const pw        = await ask(rl, '간편번호: ');
  const pw2       = await ask(rl, '간편번호2 (재설정용 다른 번호): ');
  const mobileNum = await ask(rl, '통신사 (1.SKT 2.KT 3.LG U+ 4.SKT알뜰 5.KT알뜰 6.LG알뜰): ');
  const mobile    = CARRIERS[mobileNum] ?? mobileNum;
  const phone     = await ask(rl, '휴대폰번호 (숫자만, 예: 01012345678): ');
  const jumin     = await ask(rl, '주민번호 뒷자리 7자리: ');
  const cardno    = await ask(rl, '카드번호 16자리 (하이픈 없이): ');
  const expiry    = await ask(rl, '카드 유효기간 (MMYY, 예: 1228): ');
  const cvc       = await ask(rl, 'CVC 3자리: ');
  const userid    = await ask(rl, '아이디: ');
  const userpw    = await ask(rl, '비밀번호1 (영문+숫자+특수문자 8~20자): ');
  const userpw2   = await ask(rl, '비밀번호2 (비밀번호1과 다른 값, 동일비밀번호 거부 시 대체용): ');
  rl.close();
  return { name, birth, sex, cardpw, pw, pw2, mobile, phone, jumin, cardno, expiry, cvc, userid, userpw, userpw2 };
}
