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

describe('앱 로그인 및 실행', () => {
  const { ctx, captureFailure } = useDriver();

  // 테스트 1: 앱 실행
  test('1. 앱 실행 / 위치 확인 팝업 처리', async (t) => {
    try {
      console.log('\n>>> 테스트 1 시작: 앱 활성화\n');
      await activateAppAndHandlePopup(ctx.driver);
      console.log('>>> 테스트 1 완료: 앱 활성화 성공\n');
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  // 테스트 2: 본인 정보 입력
  test('2. 본인 정보 입력', async (t) => {
    try {
      console.log('\n>>> 테스트 2 시작: 본인 정보 입력\n');
      await enterUserInfo(ctx.driver);
      console.log('>>> 테스트 2 완료: 본인 정보 입력 성공\n');
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  // 테스트 3: 본인인증 진행 (통신사 선택 포함)
  test('3. 본인인증 진행', async (t) => {
    try {
      console.log('\n>>> 테스트 3 시작: 본인인증 진행\n');
      await selectCarrier(ctx.driver);
      await requestAuthentication(ctx.driver);
      console.log('>>> 테스트 3 완료: 본인인증 진행 성공\n');
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  // 테스트 4: 카드 비번 입력
  test('4. 카드 비번 입력', async (t) => {
    try {
      console.log('\n>>> 테스트 4 시작: 카드 비번 입력\n');
      await enterCardPin(ctx.driver);
      console.log('>>> 테스트 4 완료: 카드 비번 입력 성공\n');
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  // 테스트 5: 간편번호 입력
  test('5. 간편번호 입력', async (t) => {
    try {
      console.log('\n>>> 테스트 5 시작: 간편번호 입력\n');
      await enterSimplePin(ctx.driver);
      console.log('>>> 테스트 5 완료: 간편번호 입력 성공\n');
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  // 테스트 6: 디폴트 팝업 종료
  test('6. 디폴트 팝업 종료', async (t) => {
    try {
      console.log('\n>>> 테스트 6 시작: 디폴트 팝업 종료\n');
      await closeDefaultPopups(ctx.driver);
      console.log('>>> 테스트 6 완료: 디폴트 팝업 종료 성공\n');
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });
});
