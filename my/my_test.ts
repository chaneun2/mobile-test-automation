import { test, describe, before } from 'node:test';
import { useDriver } from '../base.js';
import { goToMyPage, captureScreen, tapAndCapture, scrollMyPageToTop } from './app_my.js';
import { runStep } from '../utils/testHelper.js';

// ─────────────────────────────────────────────────────────────────
// MY 탭 테스트
// ─────────────────────────────────────────────────────────────────
describe('MY 탭', () => {
  const { ctx, captureSuccess, captureFailure } = useDriver('my');

  // ── MY 탭 진입 ─────────────────────────────────────────────────
  test('MY 탭 진입', async (t) => {
    try {
      await runStep('MY 탭 진입', async () => {
        await goToMyPage(ctx.driver);
        await captureScreen(ctx.driver, 'MY_진입');
      });
    } catch (e) { await captureFailure(t.name); throw e; }
  });

  // ══════════════════════════════════════════════════════════════
  // 회원 정보 영역
  // ══════════════════════════════════════════════════════════════
  describe('회원 정보', () => {
    before(async () => {
      await goToMyPage(ctx.driver);
      await ctx.driver.pause(1000);
    });

    test('회원정보 조회', async (t) => {
      try {
        await runStep('회원정보 조회', async () => {
          await scrollMyPageToTop(ctx.driver);
          await tapAndCapture(ctx.driver, '회원정보');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('포인트 조회', async (t) => {
      try {
        await runStep('포인트 조회', async () => {
          await scrollMyPageToTop(ctx.driver);
          await tapAndCapture(ctx.driver, '포인트');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });
  });

  // ══════════════════════════════════════════════════════════════
  // 고객지원 영역
  // ══════════════════════════════════════════════════════════════
  describe('고객지원', () => {
    before(async () => {
      await goToMyPage(ctx.driver);
      await ctx.driver.pause(1000);
    });

    test('공지사항', async (t) => {
      try {
        await runStep('공지사항', async () => {
          await scrollMyPageToTop(ctx.driver);
          await tapAndCapture(ctx.driver, '공지사항');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('자주하는 질문', async (t) => {
      try {
        await runStep('자주하는 질문', async () => {
          await scrollMyPageToTop(ctx.driver);
          await tapAndCapture(ctx.driver, '자주하는 질문');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('1:1 문의', async (t) => {
      try {
        await runStep('1:1 문의', async () => {
          await scrollMyPageToTop(ctx.driver);
          await tapAndCapture(ctx.driver, '1:1 문의');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });
  });

  // ══════════════════════════════════════════════════════════════
  // 앱 설정 영역
  // ══════════════════════════════════════════════════════════════
  describe('앱 설정', () => {
    before(async () => {
      await goToMyPage(ctx.driver);
      await ctx.driver.pause(1000);
    });

    test('알림 설정', async (t) => {
      try {
        await runStep('알림 설정', async () => {
          await scrollMyPageToTop(ctx.driver);
          await tapAndCapture(ctx.driver, '알림 설정');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('보안 설정', async (t) => {
      try {
        await runStep('보안 설정', async () => {
          await scrollMyPageToTop(ctx.driver);
          await tapAndCapture(ctx.driver, '보안 설정');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('이용약관', async (t) => {
      try {
        await runStep('이용약관', async () => {
          await scrollMyPageToTop(ctx.driver);
          await tapAndCapture(ctx.driver, '이용약관');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('개인정보 처리방침', async (t) => {
      try {
        await runStep('개인정보 처리방침', async () => {
          await scrollMyPageToTop(ctx.driver);
          await tapAndCapture(ctx.driver, '개인정보 처리방침', 6, async (driver) => {
            await driver.back(); await driver.pause(2000);
            await driver.back(); await driver.pause(1000); // WebView 닫기
          });
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });

    test('앱 버전 정보 확인', async (t) => {
      try {
        await runStep('앱 버전 정보 확인', async () => {
          await scrollMyPageToTop(ctx.driver);
          await tapAndCapture(ctx.driver, '버전 정보');
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });
  });
});
