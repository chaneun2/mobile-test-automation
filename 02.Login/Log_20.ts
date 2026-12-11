// import { test, describe } from 'node:test';
// import assert from 'node:assert';
// import { useDriver } from '../base.js';
//
// describe('로그인 > 로그인(지문) (Android) > 간편번호 로그인', () => {
//   const { ctx, captureFailure, captureSuccess } = useDriver('Log_20', { noReset: true });
//
//   test('Log_20-1. 로그인 > 로그인(지문) (Android) > 간편번호 로그인', async (t) => {
//     let pinLoginShown = false;
//     let pinKeyShown = false;
//     try {
//       // 선행 조건: 지문 설정된 상태
//       await ctx.driver.terminateApp('com.lcacApp');
//       await ctx.driver.pause(500);
//       await ctx.driver.activateApp('com.lcacApp');
//       await ctx.driver.pause(3000);
//
//       // 1. 앱 실행 (지문 로그인 화면)
//       // 2. 지문 로그인 > 지문 오입력 5회 오류 팝업
//       // ※ 지문 오입력 시뮬레이션은 실기기 직접 입력 또는 시스템 레벨 지원 필요
//       // ※ 실행 환경에 따라 아래 방법으로 지문 오류 팝업 대기
//       const fingerprintErrorPopup = ctx.driver.$('//android.widget.TextView[contains(@text,"지문 인증 실패")]');
//       await fingerprintErrorPopup.waitForDisplayed({ timeout: 60000 });
//
//       // [간편번호 로그인] 버튼 탭
//       const pinLoginBtn = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호 로그인")]');
//       await pinLoginBtn.waitForDisplayed({ timeout: 10000 });
//       await pinLoginBtn.click();
//       await ctx.driver.pause(1000);
//
//       // 기대결과 1: 간편번호 로그인 페이지 노출되어야 함
//       const pinLoginTitle = ctx.driver.$('//android.widget.TextView[contains(@text,"간편번호 로그인")]');
//       await pinLoginTitle.waitForDisplayed({ timeout: 10000 });
//       pinLoginShown = await pinLoginTitle.isDisplayed();
//
//       // 기대결과 2: 간편번호 입력 키패드 노출되어야 함
//       const pinKey = ctx.driver.$('//android.widget.ImageView[@content-desc="1"]');
//       pinKeyShown = await pinKey.isDisplayed().catch(() => false);
//       await captureSuccess(t.name);
//     } catch (err) {
//       await captureFailure(t.name);
//       throw err;
//     }
//     assert.ok(pinLoginShown, '지문 오류 팝업에서 [간편번호 로그인] 탭 후 간편번호 로그인 페이지가 노출되지 않음');
//     assert.ok(pinKeyShown, '간편번호 로그인 페이지에서 입력 키패드가 노출되지 않음');
//   });
// });
