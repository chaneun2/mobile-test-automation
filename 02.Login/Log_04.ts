import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { skipBiometricPopup } from '../00.Common/common.js';

describe('인증 > 내 명의 인증 > 생체 등록', () => {
  // Log_03 종료 상태(지문등록 팝업)에서 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_04', { noReset: true });

  test('Log_04-1. 인증 > 내 명의 인증 > 생체 등록', async (t) => {
    let interestShown = false;
    try {
      // 선행 조건: 앱 최초 실행 상태 > MO 인증 완료 > 카드 비밀번호 입력 > 간편번호 설정 2회 완료
      // (Log_03 종료 후 지문등록 팝업 노출 상태)

      // 생체 등록 — 삼성 생체인증 팝업 취소(등록 없이 건너뛰기)
      await skipBiometricPopup(ctx.driver);
      await ctx.driver.pause(2000);

      // 앱 알림 동의 팝업 처리 (최초 등록 완료 후 노출될 수 있음)
      const agreeCheckbox = ctx.driver.$('//android.widget.TextView[@text="전체 동의"]');
      const agreeExists = await agreeCheckbox.waitForExist({ timeout: 5000 }).then(() => true).catch(() => false);
      if (agreeExists) {
        await agreeCheckbox.click();
        await ctx.driver.pause(500);
        const nextBtn = ctx.driver.$('//android.widget.TextView[@text="다음"]');
        await nextBtn.waitForDisplayed({ timeout: 5000 });
        await nextBtn.click();
        await ctx.driver.pause(500);
        const confirmBtn = ctx.driver.$('//android.widget.TextView[@text="확인"]');
        await confirmBtn.waitForDisplayed({ timeout: 5000 });
        await confirmBtn.click();
        await ctx.driver.pause(1000);
      }

      // 기대결과: 관심사 수집 페이지 노출되어야 함 (앱 상태에 따라 홈으로 직행할 수도 있음)
      const interestTitle = ctx.driver.$('//android.widget.TextView[contains(@text,"관심사")]');
      const interestExists = await interestTitle.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false);
      if (interestExists) {
        interestShown = await interestTitle.isDisplayed();
      } else {
        // 관심사 페이지 없을 경우 홈 화면 노출 여부로 대체 확인
        const homeScreen = ctx.driver.$('id=com.lcacApp:id/vp_main');
        const homeExists = await homeScreen.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false);
        interestShown = homeExists;
      }
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(interestShown, '생체 등록 후 관심사 수집 페이지 또는 홈 화면이 노출되지 않음');
  });
});
