import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMoAuthStart, doMoAuthSend, enterCardPw, enterSimplePin } from '../00.Common/common.js';

const { name: userName, birth: userBirth, sex, cardpw, pw: simplePin, mobile } = await getUserInfo();

// noReset: true → 세 테스트가 앱 재시작 없이 상태를 이어받음
describe('Log_03~05. 인증 > 간편번호 설정 > 생체등록 > 관심사', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_03', { noReset: true });

  test('Log_03-1. 간편번호 설정 2회 완료 후 지문등록 바텀시트 노출', async (t) => {
    let biometricSheetShown = false;
    try {
      // 앱이 이전 테스트(Log_02) 상태로 남아 있을 수 있으므로 강제 종료 후 재시작
      try { await ctx.driver.terminateApp('com.lcacApp'); } catch {}
      await ctx.driver.pause(500);
      await doMoAuthStart(ctx.driver, { name: userName, birth: userBirth, sex, mobile });
      await doMoAuthSend(ctx.driver);
      await enterCardPw(ctx.driver, cardpw);
      await enterSimplePin(ctx.driver, simplePin);

      // 삼성 생체인증 시스템 팝업(바텀시트) 노출 확인
      const biometricSheet = ctx.driver.$('//android.widget.TextView[@text="지문으로 인증하세요."]');
      await biometricSheet.waitForDisplayed({ timeout: 10000 });
      biometricSheetShown = await biometricSheet.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    // assert: 간편번호 2회 입력 완료 후 삼성 생체인증 바텀시트("지문으로 인증하세요.") 노출 여부
    assert.ok(biometricSheetShown, '생체인증 등록 바텀시트가 노출되지 않음');
  });

  test('Log_04-1. 생체 등록 바텀시트 취소 후 관심사 수집 페이지 노출', async (t) => {
    let pageTitle = '';
    try {
      // Log_03-1 종료 상태(삼성 생체인증 팝업)에서 이어서 진행
      // "취소" → 바로 관심사 수집 페이지로 이동
      const cancelBtn = ctx.driver.$('id=com.samsung.android.biometrics.app.setting:id/button_cancel');
      await cancelBtn.waitForDisplayed({ timeout: 10000 });
      await cancelBtn.click();

      const titleEl = ctx.driver.$('//android.widget.TextView[@text="요즘 어떤 것에 관심 있나요?"]');
      await titleEl.waitForDisplayed({ timeout: 10000 });
      pageTitle = await titleEl.getText();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    // assert: 생체인증 바텀시트 취소 후 관심사 수집 페이지 타이틀 텍스트 일치 여부
    assert.strictEqual(pageTitle, '요즘 어떤 것에 관심 있나요?', `관심사 수집 페이지 타이틀 불일치. actual: "${pageTitle}"`);
  });

  test('Log_05-2. 관심사 설정 후 홈 페이지 노출', async (t) => {
    let homePageShown = false;
    try {
      // Log_04-1 종료 상태(관심사 페이지)에서 이어서 진행
      // X 버튼(페이지 닫기) 탭
      const closeBtn = ctx.driver.$('//android.widget.Button[@content-desc="페이지 닫기"]');
      await closeBtn.waitForDisplayed({ timeout: 10000 });
      await closeBtn.click();

      // 확인 팝업에서 "다음에" 탭
      const laterBtn = ctx.driver.$('//android.widget.Button[@text="다음에"]');
      await laterBtn.waitForDisplayed({ timeout: 10000 });
      await laterBtn.click();

      // 공지 팝업이 있을 수도 있음 → 닫기 버튼(content-desc="닫기") try-catch로 처리
      try {
        const noticeClose = ctx.driver.$('//android.view.View[@content-desc="닫기"]');
        await noticeClose.waitForDisplayed({ timeout: 5000 });
        await noticeClose.click();
      } catch {}

      // 홈 화면 진입 확인: 홈 전용 ViewPager 노출 여부
      const homeViewPager = ctx.driver.$('id=com.lcacApp:id/vp_main');
      await homeViewPager.waitForDisplayed({ timeout: 10000 });
      homePageShown = await homeViewPager.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    // assert: 관심사 닫기(다음에) 후 홈 화면 ViewPager(vp_main) 노출 여부
    assert.ok(homePageShown, '홈 화면이 노출되지 않음 (vp_main not displayed)');
  });
});
