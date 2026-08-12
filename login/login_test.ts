import { test, describe } from 'node:test';
import { useDriver } from '../base.js';
import {
  activateAppAndHandlePopup,
  enterUserInfo,
  selectCarrier,
  requestAuthentication,
  enterCardPin,
  enterSimplePin,
  closeDefaultPopups,
  handleExitPopup,
} from './app_login.js';
import { runStep } from '../utils/testHelper.js';

describe('앱 로그인 및 실행', () => {
  const { ctx, captureSuccess, captureFailure } = useDriver('login');

  test('1. 앱 실행 / 위치 확인 팝업 처리', async (t) => {
    try {
      await runStep(t.name, async () => { await activateAppAndHandlePopup(ctx.driver); });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('2. 본인 정보 입력', async (t) => {
    try {
      await runStep(t.name, async () => { await enterUserInfo(ctx.driver); });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('3. 본인인증 진행', async (t) => {
    try {
      await runStep(t.name, async () => {
        await selectCarrier(ctx.driver);
        await requestAuthentication(ctx.driver);
      });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('4. 카드 비번 입력', async (t) => {
    try {
      await runStep(t.name, async () => { await enterCardPin(ctx.driver); });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('5. 간편번호 입력', async (t) => {
    try {
      await runStep(t.name, async () => { await enterSimplePin(ctx.driver); });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('6. 디폴트 팝업 종료', async (t) => {
    try {
      await runStep(t.name, async () => { await closeDefaultPopups(ctx.driver); });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('7. 앱 종료 팝업 처리', async (t) => {
    try {
      await runStep(t.name, async () => { await handleExitPopup(ctx.driver); });
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });
});
