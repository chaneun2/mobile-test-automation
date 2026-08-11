import { test, describe } from 'node:test';

import { useDriver } from '../base.ts';
import {
  navigateToCreditCardApply,
  selectCard,
  enterApplicantInfo,
  agreeToTerms,
  confirmApplication,
} from './app_credit_card.js';
import { runStep } from '../utils/testHelper.js';

describe('신용카드 신청', () => {
  const { ctx, captureFailure } = useDriver();

  test('1. 신용카드 신청 화면 진입', async (t) => {
    try {
      await runStep('신용카드 신청 화면 진입', async () => {
        await navigateToCreditCardApply(ctx.driver);
      });
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('2. 카드 선택', async (t) => {
    try {
      await runStep('카드 선택', async () => {
        await selectCard(ctx.driver);
      });
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('3. 본인 정보 입력', async (t) => {
    try {
      await runStep('본인 정보 입력', async () => {
        await enterApplicantInfo(ctx.driver);
      });
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('4. 본인 확인 및 약관 동의', async (t) => {
    try {
      await runStep('본인 확인 및 약관 동의', async () => {
        await agreeToTerms(ctx.driver);
      });
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('5. 신청 완료 확인', async (t) => {
    try {
      await runStep('신청 완료 확인', async () => {
        await confirmApplication(ctx.driver);
      });
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });
});
