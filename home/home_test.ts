import { test, describe, before } from 'node:test';
import { useDriver } from '../base.js';
import {
  goHome,
  captureScreen,
  switchBottomTab,
  clickSearch,
  clickNotification,
  scrollHome,
  scrollHomeToTop,
  tapQuickMenu,
} from './app_home.js';
import { runStep } from '../utils/testHelper.js';

// ─────────────────────────────────────────────────────────────────
// 홈 화면 테스트
// ─────────────────────────────────────────────────────────────────
describe('홈 화면', () => {
  const { ctx, captureSuccess, captureFailure } = useDriver('home');

  // ── 홈 랜딩 ────────────────────────────────────────────────────
  test('홈 화면 랜딩 확인', async (t) => {
    try {
      await runStep('홈 화면 랜딩 확인', async () => {
        await goHome(ctx.driver);
        await captureScreen(ctx.driver, '홈_랜딩');
      });
    } catch (e) { await captureFailure(t.name); throw e; }
  });

  test('홈 화면 스크롤 — 하단 콘텐츠 확인', async (t) => {
    try {
      await runStep('홈 화면 스크롤', async () => {
        await scrollHome(ctx.driver, 3);
        await captureScreen(ctx.driver, '홈_스크롤_중단');
        await scrollHome(ctx.driver, 3);
        await captureScreen(ctx.driver, '홈_스크롤_하단');
        await scrollHomeToTop(ctx.driver);
      });
    } catch (e) { await captureFailure(t.name); throw e; }
  });

  // ══════════════════════════════════════════════════════════════
  // 헤더 기능
  // ══════════════════════════════════════════════════════════════
  describe('헤더 기능', () => {
    before(async () => {
      await goHome(ctx.driver);
    });

    test('검색 버튼 진입', async (t) => {
      try {
        await runStep('검색 버튼 진입', async () => {
          await clickSearch(ctx.driver);
          await captureScreen(ctx.driver, '검색_화면');
          await ctx.driver.back();
          await ctx.driver.pause(1500);
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('알림 버튼 진입', async (t) => {
      try {
        await runStep('알림 버튼 진입', async () => {
          await goHome(ctx.driver);
          await clickNotification(ctx.driver);
          await captureScreen(ctx.driver, '알림_화면');
          await ctx.driver.back();
          await ctx.driver.pause(1500);
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });
  });

  // ══════════════════════════════════════════════════════════════
  // 홈 퀵메뉴 (카드 이용내역, 결제 등 홈 상단 바로가기)
  // ══════════════════════════════════════════════════════════════
  describe('홈 퀵메뉴', () => {
    before(async () => {
      await goHome(ctx.driver);
    });

    test('이용내역 바로가기', async (t) => {
      try {
        await runStep('이용내역 바로가기', async () => {
          await goHome(ctx.driver);
          await tapQuickMenu(ctx.driver, '이용내역');
          await captureScreen(ctx.driver, '퀵_이용내역');
          await ctx.driver.back(); await ctx.driver.pause(1500);
          await ctx.driver.back(); await ctx.driver.pause(1000);
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('결제 바로가기', async (t) => {
      try {
        await runStep('결제 바로가기', async () => {
          await goHome(ctx.driver);
          await tapQuickMenu(ctx.driver, '결제');
          await captureScreen(ctx.driver, '퀵_결제');
          await ctx.driver.back(); await ctx.driver.pause(1500);
          await ctx.driver.back(); await ctx.driver.pause(1000);
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('한도조회 바로가기', async (t) => {
      try {
        await runStep('한도조회 바로가기', async () => {
          await goHome(ctx.driver);
          await tapQuickMenu(ctx.driver, '한도');
          await captureScreen(ctx.driver, '퀵_한도조회');
          await ctx.driver.back(); await ctx.driver.pause(1500);
          await ctx.driver.back(); await ctx.driver.pause(1000);
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });
  });

  // ══════════════════════════════════════════════════════════════
  // 하단 탭 네비게이션
  // ══════════════════════════════════════════════════════════════
  describe('하단 탭 네비게이션', () => {
    before(async () => {
      await goHome(ctx.driver);
    });

    test('혜택 탭 전환', async (t) => {
      try {
        await runStep('혜택 탭 전환', async () => {
          await switchBottomTab(ctx.driver, '혜택');
          await captureScreen(ctx.driver, '하단탭_혜택');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('MY 탭 전환', async (t) => {
      try {
        await runStep('MY 탭 전환', async () => {
          await switchBottomTab(ctx.driver, 'MY');
          await captureScreen(ctx.driver, '하단탭_MY');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('홈 탭 복귀', async (t) => {
      try {
        await runStep('홈 탭 복귀', async () => {
          await switchBottomTab(ctx.driver, '홈');
          await captureScreen(ctx.driver, '하단탭_홈_복귀');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });
  });
});
