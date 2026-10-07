// 1회성 Teams 사용자 토큰 발급 스크립트
// 실행: node --env-file=.env --import tsx/esm get-teams-token.ts

const TENANT_ID  = process.env.TENANT_ID!;
const CLIENT_ID  = process.env.CLIENT_ID!;
const SCOPE      = 'https://graph.microsoft.com/ChannelMessage.Send https://graph.microsoft.com/Files.ReadWrite.All https://graph.microsoft.com/offline_access offline_access';

async function main() {
  // 1단계: device code 요청
  const dcRes = await fetch(
    `https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/devicecode`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: CLIENT_ID, scope: SCOPE }),
    },
  );
  const dc = await dcRes.json() as any;
  if (!dc.device_code) { console.error('실패:', dc); process.exit(1); }

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('① 브라우저에서 아래 URL 열기:');
  console.log(`   ${dc.verification_uri}`);
  console.log('② 아래 코드 입력:');
  console.log(`   ${dc.user_code}`);
  console.log('③ 회사 계정으로 로그인');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // 2단계: 로그인 완료될 때까지 폴링
  const interval = (dc.interval ?? 5) * 1000;
  while (true) {
    await new Promise(r => setTimeout(r, interval));
    const tokenRes = await fetch(
      `https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type:  'urn:ietf:params:oauth:grant-type:device_code',
          client_id:   CLIENT_ID,
          device_code: dc.device_code,
        }),
      },
    );
    const token = await tokenRes.json() as any;

    if (token.refresh_token) {
      console.log('✅ 로그인 성공!\n');
      console.log('.env 파일에 아래 줄을 추가하세요:\n');
      console.log(`TEAMS_REFRESH_TOKEN=${token.refresh_token}`);
      console.log('\n(access_token은 자동 갱신되므로 저장 불필요)');
      break;
    }
    if (token.error === 'authorization_pending') {
      process.stdout.write('.');
      continue;
    }
    console.error('\n오류:', token); process.exit(1);
  }
}

main();
