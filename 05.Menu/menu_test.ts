import { test, describe, before } from 'node:test';
import { readdirSync, rmSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

import { useDriver } from '../base.js';
import { enterFullMenu, navigateAndCapture } from './app_menu.js';
import { runStep } from '../utils/testHelper.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ─────────────────────────────────────────────────────────────────
// 전체메뉴 랜딩 테스트
// ─────────────────────────────────────────────────────────────────
describe('전체메뉴 랜딩', () => {
  const { ctx, captureFailure } = useDriver('menu', { noReset: true });

  before(async () => {
    // reporter 초기화
    const menuReporterDir = join(__dirname, '..', 'reporter', 'menu');
    for (const sub of ['screenshots', 'failures']) {
      const d = join(menuReporterDir, sub);
      try { for (const f of readdirSync(d)) rmSync(join(d, f)); } catch {}
    }
    // 앱을 홈화면 상태로 초기화 (테스트 시작 전 1회만)
    try { await ctx.driver.terminateApp('com.lcacApp'); } catch {}
    await ctx.driver.pause(1000);
    await ctx.driver.activateApp('com.lcacApp');
    await ctx.driver.pause(3000);
  });

  // ── 전체메뉴 진입 ──────────────────────────────────────────────
  test('전체메뉴 진입', async (t) => {
    try {
      await runStep('전체메뉴 진입', async () => { await enterFullMenu(ctx.driver); });
    } catch (e) { await captureFailure(t.name); throw e; }
  });

  // ══════════════════════════════════════════════════════════════
  // 카드 탭
  // ══════════════════════════════════════════════════════════════
  describe('카드 탭', () => {
    before(async () => { await enterFullMenu(ctx.driver); await ctx.driver.pause(2000); });

    describe('이용내역', () => {
      test('카드매니저',             async (t) => { try { await runStep('카드매니저',             async () => { await navigateAndCapture(ctx.driver, '카드', '카드매니저'            ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('이용대금명세서',         async (t) => { try { await runStep('이용대금명세서',         async () => { await navigateAndCapture(ctx.driver, '카드', '이용대금명세서'        ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('결제예정금액',           async (t) => { try { await runStep('결제예정금액',           async () => { await navigateAndCapture(ctx.driver, '카드', '결제예정금액'          ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('이용내역(매출전표)',      async (t) => { try { await runStep('이용내역(매출전표)',      async () => { await navigateAndCapture(ctx.driver, '카드', '이용내역(매출전표)'     ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('입금내역',               async (t) => { try { await runStep('입금내역',               async () => { await navigateAndCapture(ctx.driver, '카드', '입금내역'              ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('교통·하이패스 이용내역', async (t) => { try { await runStep('교통·하이패스 이용내역', async () => { await navigateAndCapture(ctx.driver, '카드', '교통·하이패스 이용내역'); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('정기결제',               async (t) => { try { await runStep('정기결제',               async () => { await navigateAndCapture(ctx.driver, '카드', '정기결제'              ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('플랜할인',               async (t) => { try { await runStep('플랜할인',               async () => { await navigateAndCapture(ctx.driver, '카드', '플랜할인'              ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('서류발급신청',           async (t) => { try { await runStep('서류발급신청',           async () => { await navigateAndCapture(ctx.driver, '카드', '서류발급신청'          ); }); } catch (e) { await captureFailure(t.name); throw e; } });
    });

    describe('이용금액 결제', () => {
      test('즉시결제',                     async (t) => { try { await runStep('즉시결제',                     async () => { await navigateAndCapture(ctx.driver, '카드', '즉시결제'                    ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('Weekly 자동결제',              async (t) => { try { await runStep('Weekly 자동결제',              async () => { await navigateAndCapture(ctx.driver, '카드', 'Weekly 자동결제'             ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('분할납부',                     async (t) => { try { await runStep('분할납부',                     async () => { await navigateAndCapture(ctx.driver, '카드', '분할납부'                    ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('LOCA 나누기',                  async (t) => { try { await runStep('LOCA 나누기',                  async () => { await navigateAndCapture(ctx.driver, '카드', 'LOCA 나누기'                 ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('일부결제금액이월약정(리볼빙)', async (t) => { try { await runStep('일부결제금액이월약정(리볼빙)', async () => { await navigateAndCapture(ctx.driver, '카드', '일부결제금액이월약정(리볼빙)'); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('이용한도',                     async (t) => { try { await runStep('이용한도',                     async () => { await navigateAndCapture(ctx.driver, '카드', '이용한도'                    ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('특별한도',                     async (t) => { try { await runStep('특별한도',                     async () => { await navigateAndCapture(ctx.driver, '카드', '특별한도'                    ); }); } catch (e) { await captureFailure(t.name); throw e; } });
    });

    describe('카드 신청', () => {
      test('신용카드',           async (t) => { try { await runStep('신용카드',           async () => { await navigateAndCapture(ctx.driver, '카드', '신용카드'          ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('체크카드',           async (t) => { try { await runStep('체크카드',           async () => { await navigateAndCapture(ctx.driver, '카드', '체크카드'          ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('가족카드',           async (t) => { try { await runStep('가족카드',           async () => { await navigateAndCapture(ctx.driver, '카드', '가족카드'          ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('상품권·기프트카드',  async (t) => { try { await runStep('상품권·기프트카드',  async () => { await navigateAndCapture(ctx.driver, '카드', '상품권·기프트카드' ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('티니카드(용돈카드)', async (t) => { try { await runStep('티니카드(용돈카드)', async () => { await navigateAndCapture(ctx.driver, '카드', '티니카드(용돈카드)'); }); } catch (e) { await captureFailure(t.name); throw e; } });
    });

    describe('카드분실', () => {
      test('분실신고',      async (t) => { try { await runStep('분실신고',      async () => { await navigateAndCapture(ctx.driver, '카드', '분실신고'     ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('분실신고 해제', async (t) => { try { await runStep('분실신고 해제', async () => { await navigateAndCapture(ctx.driver, '카드', '분실신고 해제'); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('카드재발급',    async (t) => { try { await runStep('카드재발급',    async () => { await navigateAndCapture(ctx.driver, '카드', '카드재발급'   ); }); } catch (e) { await captureFailure(t.name); throw e; } });
    });

    describe('내 카드 정보', () => {
      test('보유카드조회',            async (t) => { try { await runStep('보유카드조회',            async () => { await navigateAndCapture(ctx.driver, '카드', '보유카드조회'           ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('발급상황 조회',           async (t) => { try { await runStep('발급상황 조회',           async () => { await navigateAndCapture(ctx.driver, '카드', '발급상황 조회'          ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('카드 사용등록',           async (t) => { try { await runStep('카드 사용등록',           async () => { await navigateAndCapture(ctx.driver, '카드', '카드 사용등록'          ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('결제일 변경',             async (t) => { try { await runStep('결제일 변경',             async () => { await navigateAndCapture(ctx.driver, '카드', '결제일 변경'            ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('결제계좌 변경',           async (t) => { try { await runStep('결제계좌 변경',           async () => { await navigateAndCapture(ctx.driver, '카드', '결제계좌 변경'          ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('가상계좌 신청·조회',      async (t) => { try { await runStep('가상계좌 신청·조회',      async () => { await navigateAndCapture(ctx.driver, '카드', '가상계좌 신청·조회'     ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('명세서 수령방법',         async (t) => { try { await runStep('명세서 수령방법',         async () => { await navigateAndCapture(ctx.driver, '카드', '명세서 수령방법'         ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('알림 서비스',             async (t) => { try { await runStep('알림 서비스',             async () => { await navigateAndCapture(ctx.driver, '카드', '알림 서비스'            ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('알림 설정',               async (t) => { try { await runStep('알림 설정',               async () => { await navigateAndCapture(ctx.driver, '카드', '알림 설정'              ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('해외 이용',               async (t) => { try { await runStep('해외 이용',               async () => { await navigateAndCapture(ctx.driver, '카드', '해외 이용'              ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('카드 해지', async (t) => {
        try {
          await runStep('카드 해지', async () => {
            await navigateAndCapture(ctx.driver, '카드', '카드 해지', 15, async (driver) => {
              await driver.back(); await driver.pause(2000);
              await driver.back(); await driver.pause(1000);
              await enterFullMenu(driver); await driver.pause(2000);
              await driver.back(); await driver.pause(1000); // 탭 전환 전 메뉴 종료
            });
          });
        } catch (e) { await captureFailure(t.name); throw e; }
      });
      // 간편번호인증키패드출력
      // test('카드 비밀번호 등록·변경', async (t) => { try { await runStep('카드 비밀번호 등록·변경', async () => { await navigateAndCapture(ctx.driver, '카드', '카드 비밀번호 등록·변경'); }); } catch (e) { await captureFailure(t.name); throw e; } });
      // test('온라인회원탈퇴',           async (t) => { try { await runStep('온라인회원탈퇴',           async () => { await navigateAndCapture(ctx.driver, '카드', '온라인회원탈퇴'          ); }); } catch (e) { await captureFailure(t.name); throw e; } });
    });

  });

  // ══════════════════════════════════════════════════════════════
  // 금융 탭
  // ══════════════════════════════════════════════════════════════
  describe('금융 탭', () => {
    before(async () => { await enterFullMenu(ctx.driver); await ctx.driver.pause(2000); });

    describe('LOCA MONEY', () => {
      // test('금융 한눈에 보기', async (t) => {
      //   try {
      //     await runStep('금융 한눈에 보기', async () => {
      //       await navigateAndCapture(ctx.driver, '금융', '금융 한눈에 보기', 15, async (driver) => {
      //         await driver.activateApp('com.lcacApp');
      //         await driver.pause(2000);
      //         const homeBtn = await driver.$('android=new UiSelector().className("android.view.View").instance(5)');
      //         await homeBtn.click();
      //         await driver.pause(2000);
      //         await enterFullMenu(driver);
      //         await driver.pause(2000);
      //       });
      //     });
      //   } catch (e) { await captureFailure(t.name); throw e; }
      // });
      test('장기카드대출',       async (t) => { try { await runStep('장기카드대출',       async () => { await navigateAndCapture(ctx.driver, '금융', '장기카드대출'      ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('단기카드대출',       async (t) => { try { await runStep('단기카드대출',       async () => { await navigateAndCapture(ctx.driver, '금융', '단기카드대출'      ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('대환대출',           async (t) => { try { await runStep('대환대출',           async () => { await navigateAndCapture(ctx.driver, '금융', '대환대출'          ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('신용대출 내역조회',  async (t) => { try { await runStep('신용대출 내역조회',  async () => { await navigateAndCapture(ctx.driver, '금융', '신용대출 내역조회' ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('리스케줄(기간변경)', async (t) => { try { await runStep('리스케줄(기간변경)', async () => { await navigateAndCapture(ctx.driver, '금융', '리스케줄(기간변경)'); }); } catch (e) { await captureFailure(t.name); throw e; } });
    });

    describe('자동차 금융', () => {
      test('오토할부',                  async (t) => { try { await runStep('오토할부',                  async () => { await navigateAndCapture(ctx.driver, '금융', '오토할부'                 ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('롯데렌터카 신차장기렌터카', async (t) => { try { await runStep('롯데렌터카 신차장기렌터카', async () => { await navigateAndCapture(ctx.driver, '금융', '롯데렌터카 신차장기렌터카'); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('신차일시불',                async (t) => { try { await runStep('신차일시불',                async () => { await navigateAndCapture(ctx.driver, '금융', '신차일시불'               ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('신차카드할부',              async (t) => { try { await runStep('신차카드할부',              async () => { await navigateAndCapture(ctx.driver, '금융', '신차카드할부'             ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('환승오토 할부유예',         async (t) => { try { await runStep('환승오토 할부유예',         async () => { await navigateAndCapture(ctx.driver, '금융', '환승오토 할부유예'        ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('중고차일시불',              async (t) => { try { await runStep('중고차일시불',              async () => { await navigateAndCapture(ctx.driver, '금융', '중고차일시불'             ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('중고차카드할부',            async (t) => { try { await runStep('중고차카드할부',            async () => { await navigateAndCapture(ctx.driver, '금융', '중고차카드할부'           ); }); } catch (e) { await captureFailure(t.name); throw e; } });
    });

    describe('비회원 신용대출', () => {
      test('즉시/직장인/사업자대출 내역조회', async (t) => { try { await runStep('즉시/직장인/사업자대출 내역조회', async () => { await navigateAndCapture(ctx.driver, '금융', '즉시/직장인/사업자대출 내역조회'); }); } catch (e) { await captureFailure(t.name); throw e; } });
    });

    describe('일반대출', () => {
      test('임대주택전세대출', async (t) => {
        try {
          await runStep('임대주택전세대출', async () => {
            await navigateAndCapture(ctx.driver, '금융', '임대주택전세대출', 15, async (driver) => {
              await driver.back(); await driver.pause(2000);
              await driver.back(); await driver.pause(1000);
              await enterFullMenu(driver); await driver.pause(2000);
              await driver.back(); await driver.pause(1000); // 탭 전환 전 메뉴 종료
            });
          });
        } catch (e) { await captureFailure(t.name); throw e; }
      });
    });

  });

  // ══════════════════════════════════════════════════════════════
  // 혜택 탭
  // ══════════════════════════════════════════════════════════════
  describe('혜택 탭', () => {
    before(async () => { await enterFullMenu(ctx.driver); await ctx.driver.pause(2000); });

    describe('로카 투어', () => {
      test('로카숲투어', async (t) => { try { await runStep('로카숲투어', async () => { await navigateAndCapture(ctx.driver, '혜택', '로카숲투어'); }); } catch (e) { await captureFailure(t.name); throw e; } });
    });

    describe('로카 혜택', () => {
      test('혜택플러스',                      async (t) => { try { await runStep('혜택플러스',                      async () => { await navigateAndCapture(ctx.driver, '혜택', '혜택플러스'                     ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('혜택리포트',                      async (t) => { try { await runStep('혜택리포트',                      async () => { await navigateAndCapture(ctx.driver, '혜택', '혜택리포트'                     ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('캘린더',                          async (t) => { try { await runStep('캘린더',                          async () => { await navigateAndCapture(ctx.driver, '혜택', '캘린더'                         ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('로카쓰고 돌려받기',               async (t) => { try { await runStep('로카쓰고 돌려받기',               async () => { await navigateAndCapture(ctx.driver, '혜택', '로카쓰고 돌려받기'              ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('머니모아',                        async (t) => { try { await runStep('머니모아',                        async () => { await navigateAndCapture(ctx.driver, '혜택', '머니모아'                       ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('TOUCH',                           async (t) => { try { await runStep('TOUCH',                           async () => { await navigateAndCapture(ctx.driver, '혜택', 'TOUCH'                          ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('포인트 조회',                     async (t) => { try { await runStep('포인트 조회',                     async () => { await navigateAndCapture(ctx.driver, '혜택', '포인트 조회'                    ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('내 주변 혜택',                    async (t) => { try { await runStep('내 주변 혜택',                    async () => { await navigateAndCapture(ctx.driver, '혜택', '내 주변 혜택'                   ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('진행중 이벤트',                   async (t) => { try { await runStep('진행중 이벤트',                   async () => { await navigateAndCapture(ctx.driver, '혜택', '진행중 이벤트'                  ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('띵 콘텐츠',                      async (t) => { try { await runStep('띵 콘텐츠',                      async () => { await navigateAndCapture(ctx.driver, '혜택', '띵 콘텐츠'                     ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('로카파트너스',                    async (t) => { try { await runStep('로카파트너스',                    async () => { await navigateAndCapture(ctx.driver, '혜택', '로카파트너스'                   ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('LGU+ 5G 무제한 요금제',           async (t) => { try { await runStep('LGU+ 5G 무제한 요금제',           async () => { await navigateAndCapture(ctx.driver, '혜택', 'LGU+ 5G 무제한 요금제'          ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('롯데멤버스 카드 L.POINT 미리적립', async (t) => { try { await runStep('롯데멤버스 카드 L.POINT 미리적립', async () => { await navigateAndCapture(ctx.driver, '혜택', '롯데멤버스 카드 L.POINT 미리적립'); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('티빙 이용권',                     async (t) => { try { await runStep('티빙 이용권',                     async () => { await navigateAndCapture(ctx.driver, '혜택', '티빙 이용권'                    ); }); } catch (e) { await captureFailure(t.name); throw e; } });
    });

    describe('정부지원 혜택', () => {
      test('고유가 피해지원금',        async (t) => { try { await runStep('고유가 피해지원금',        async () => { await navigateAndCapture(ctx.driver, '혜택', '고유가 피해지원금'       ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('국가바우처',               async (t) => { try { await runStep('국가바우처',               async () => { await navigateAndCapture(ctx.driver, '혜택', '국가바우처'             ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('교육급여바우처',           async (t) => { try { await runStep('교육급여바우처',           async () => { await navigateAndCapture(ctx.driver, '혜택', '교육급여바우처'         ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('경차유류세환급',           async (t) => { try { await runStep('경차유류세환급',           async () => { await navigateAndCapture(ctx.driver, '혜택', '경차유류세환급'         ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('소상공인 경영안정 바우처', async (t) => { try { await runStep('소상공인 경영안정 바우처', async () => { await navigateAndCapture(ctx.driver, '혜택', '소상공인 경영안정 바우처'); }); } catch (e) { await captureFailure(t.name); throw e; } });
    });

    describe('디지로카 트래블', () => {
      test('항공',   async (t) => { try { await runStep('항공',   async () => { await navigateAndCapture(ctx.driver, '혜택', '항공'  ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('호텔',   async (t) => { try { await runStep('호텔',   async () => { await navigateAndCapture(ctx.driver, '혜택', '호텔'  ); }); } catch (e) { await captureFailure(t.name); throw e; } });
      test('렌터카', async (t) => {
        try {
          await runStep('렌터카', async () => {
            await navigateAndCapture(ctx.driver, '혜택', '렌터카', 15, async (driver) => {
              await driver.back(); await driver.pause(2000);
              await driver.back(); await driver.pause(1000);
              await enterFullMenu(driver); await driver.pause(2000);
              await driver.back(); await driver.pause(1000); // 탭 전환 전 메뉴 종료
            });
          });
        } catch (e) { await captureFailure(t.name); throw e; }
      });
    });

  });

  // ══════════════════════════════════════════════════════════════
  // 사회공헌 탭
  // ══════════════════════════════════════════════════════════════
  describe('사회공헌 탭', () => {
    before(async () => { await enterFullMenu(ctx.driver); await ctx.driver.pause(2000); });

    test('포인트 기부', async (t) => { try { await runStep('포인트 기부', async () => { await navigateAndCapture(ctx.driver, '사회공헌', '포인트 기부'); }); } catch (e) { await captureFailure(t.name); throw e; } });
    test('띵크어스', async (t) => {
      try {
        await runStep('띵크어스', async () => {
          await navigateAndCapture(ctx.driver, '사회공헌', '띵크어스', 15, async (driver) => {
            await driver.back(); await driver.pause(2000);
            await driver.back(); await driver.pause(1000);
            await enterFullMenu(driver); await driver.pause(2000);
            await driver.back(); await driver.pause(1000); // 탭 전환 전 메뉴 종료
          });
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });
  });

  // ══════════════════════════════════════════════════════════════
  // 내 가게 탭
  // ══════════════════════════════════════════════════════════════
  describe('내 가게 탭', () => {
    before(async () => { await enterFullMenu(ctx.driver); await ctx.driver.pause(2000); });

    test('내 가게 Selly 홈', async (t) => {
      try {
        await runStep('내 가게 Selly 홈', async () => {
          await navigateAndCapture(ctx.driver, '내 가게', '내 가게 Selly 홈', 15, async (driver) => {
            await driver.back(); await driver.pause(2000);
            await driver.back(); await driver.pause(1000);
            await enterFullMenu(driver); await driver.pause(2000);
            await driver.back(); await driver.pause(1000); // 전체 테스트 종료 후 메뉴 종료
          });
        });
      } catch (e) { await captureFailure(t.name); throw e; }
    });
  });

});
