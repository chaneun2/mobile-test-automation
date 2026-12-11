import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';

describe('인증 > 내 명의 인증 > 관심사 설정', () => {
  // Log_04 종료 상태(관심사 수집 페이지)에서 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_05', { noReset: true });

  test('Log_05-1. 인증 > 내 명의 인증 > 관심사 설정', async (t) => {
    let nextPageShown = false;
    try {
      // 선행 조건: 앱 최초 실행 상태 > MO 인증 완료 > 카드 비밀번호 입력 > 간편번호 설정 > 생체 등록 완료
      // (Log_04 종료 후 관심사 수집 페이지 노출 상태)

      // 3. 관심사 선택하여 [다음] 또는 [X] 탭하여 닫기
      // X 버튼으로 관심사 선택 건너뛰기 시도
      const closeBtn = ctx.driver.$('android=new UiSelector().className("android.widget.ImageButton")');
      const closeBtnExists = await closeBtn.isExisting().catch(() => false);
      if (closeBtnExists) {
        await closeBtn.click();
      } else {
        // X·다음 버튼 없을 경우 디바이스 뒤로가기 버튼
        const nextBtn = ctx.driver.$('//android.widget.TextView[@text="다음"]');
        const nextBtnExists = await nextBtn.isExisting().catch(() => false);
        if (nextBtnExists) {
          await nextBtn.waitForDisplayed({ timeout: 5000 });
          await nextBtn.click();
        } else {
          await ctx.driver.pressKeyCode(4); // Android KEYCODE_BACK
        }
      }
      await ctx.driver.pause(2000);

      // 기대결과: 관심사 설정 완료 후 홈 화면 노출되어야 함
      const homeScreen = ctx.driver.$('id=com.lcacApp:id/vp_main');
      await homeScreen.waitForDisplayed({ timeout: 20000 });
      nextPageShown = await homeScreen.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(nextPageShown, '관심사 설정 완료 후 홈 화면이 노출되지 않음');
  });
});
