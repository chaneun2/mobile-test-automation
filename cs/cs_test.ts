import { test, describe, before } from 'node:test';
import { useDriver } from '../base.js';
import { goToCustomerService, captureScreen, tapCsMenu, scrollCsPageToTop } from './app_cs.js';
import { runStep } from '../utils/testHelper.js';

// ─────────────────────────────────────────────────────────────────
// 고객지원 테스트
// ─────────────────────────────────────────────────────────────────
describe('고객지원', () => {
  const { ctx, captureSuccess, captureFailure } = useDriver('cs');

  // ── 고객지원 진입 ───────────────────────────────────────────────
  test('고객지원 진입', async (t) => {
    try {
      await runStep('고객지원 진입', async () => {
        await goToCustomerService(ctx.driver);
        await captureScreen(ctx.driver, '고객지원_진입');
      });
    } catch (e) { await captureFailure(t.name); throw e; }
  });

  // ══════════════════════════════════════════════════════════════
  // 상담 채널
  // ══════════════════════════════════════════════════════════════
  describe('상담 채널', () => {
    before(async () => {
      await goToCustomerService(ctx.driver);
      await ctx.driver.pause(1000);
    });

    test('챗봇 상담', async (t) => {
      try {
        await runStep('챗봇 상담', async () => {
          await scrollCsPageToTop(ctx.driver);
          await tapCsMenu(ctx.driver, '챗봇');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('카카오 상담', async (t) => {
      try {
        await runStep('카카오 상담', async () => {
          await scrollCsPageToTop(ctx.driver);
          await tapCsMenu(ctx.driver, '카카오');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('전화 상담', async (t) => {
      try {
        await runStep('전화 상담', async () => {
          await scrollCsPageToTop(ctx.driver);
          await tapCsMenu(ctx.driver, '전화 상담', 6, async (driver) => {
            // 전화 앱 진입 시 다이얼패드를 닫고 복귀
            await driver.pause(2000);
            await driver.back();
            await driver.pause(1500);
          });
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });
  });

  // ══════════════════════════════════════════════════════════════
  // 자주하는 질문 / FAQ
  // ══════════════════════════════════════════════════════════════
  describe('FAQ', () => {
    before(async () => {
      await goToCustomerService(ctx.driver);
      await ctx.driver.pause(1000);
    });

    test('자주하는 질문 진입', async (t) => {
      try {
        await runStep('자주하는 질문 진입', async () => {
          await scrollCsPageToTop(ctx.driver);
          await tapCsMenu(ctx.driver, '자주하는 질문');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('공지사항 진입', async (t) => {
      try {
        await runStep('공지사항 진입', async () => {
          await scrollCsPageToTop(ctx.driver);
          await tapCsMenu(ctx.driver, '공지사항');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });
  });

  // ══════════════════════════════════════════════════════════════
  // 분실 / 도난 신고 (긴급 기능 랜딩만 확인)
  // ══════════════════════════════════════════════════════════════
  describe('긴급 기능', () => {
    before(async () => {
      await goToCustomerService(ctx.driver);
      await ctx.driver.pause(1000);
    });

    test('분실·도난 신고 진입', async (t) => {
      try {
        await runStep('분실·도난 신고 진입', async () => {
          await scrollCsPageToTop(ctx.driver);
          await tapCsMenu(ctx.driver, '분실', 6, async (driver) => {
            await captureScreen(driver, '분실_도난_신고');
            await driver.back();
            await driver.pause(2000);
          });
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });
  });
});
