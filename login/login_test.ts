import { test, describe } from 'node:test';

import { useDriver } from '../base.ts';
import { runAppLogin } from './app_login.ts';

describe('앱 로그인 및 실행', () => {
  const { ctx, captureFailure } = useDriver(() => runAppLogin());

  test('로그인 플로우 실행', async (t) => {
    try {
      console.log('\n✓ 테스트 케이스 실행 완료\n');
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });
});
