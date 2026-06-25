import { test, describe } from 'node:test';

import { useDriver } from '../base.ts';
import {
  activateAppAndHandlePopup,
  enterUserInfo,
  selectCarrier,
  requestAuthentication,
  enterCardPin,
  enterSimplePin,
  closeDefaultPopups,
} from './app_login.ts';
import { runStep } from '../utils/testHelper.ts';

describe('앱 로그인 및 실행', () => {
  const { ctx, captureFailure } = useDriver();

  // 테스트 1: 앱 실행 및 위치 확인 팝업 처리
  test('1. 앱 실행 / 위치 확인 팝업 처리', async (t) => {
    try {
      await runStep(
        '앱 실행 / 위치 확인 팝업 처리',
        async () => {
          await activateAppAndHandlePopup(ctx.driver);
        }
      );
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  // 테스트 2: 본인 정보 입력
  test('2. 본인 정보 입력', async (t) => {
    try {
      await runStep(
        '본인 정보 입력',
        async () => {
          await enterUserInfo(ctx.driver);
        }
      );
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  // 테스트 3: 본인인증 진행 (통신사 선택 포함)
  test('3. 본인인증 진행', async (t) => {
    try {
      await runStep(
        '본인인증 진행',
        async () => {
          await selectCarrier(ctx.driver);
          await requestAuthentication(ctx.driver);
        }
      );
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  // 테스트 4: 카드 비번 입력
  test('4. 카드 비번 입력', async (t) => {
    try {
      await runStep(
        '카드 비번 입력',
        async () => {
          await enterCardPin(ctx.driver);
        }
      );
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  // 테스트 5: 간편번호 입력
  test('5. 간편번호 입력', async (t) => {
    try {
      await runStep(
        '간편번호 입력',
        async () => {
          await enterSimplePin(ctx.driver);
        }
      );
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  // 테스트 6: 디폴트 팝업 종료
  test('6. 디폴트 팝업 종료', async (t) => {
    try {
      await runStep(
        '디폴트 팝업 종료',
        async () => {
          await closeDefaultPopups(ctx.driver);
        }
      );
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });
});
