import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMoAuthSend, enterCardPw, enterSimplePin } from '../00.Common/common.js';

const { name: userName, birth: userBirth, sex, mobile, cardpw, pw: simplePin } = await getUserInfo();

describe('앱 재시작 > 초기 등록 > 자동로그인 OFF > 간편번호 로그인 > 홈 화면 진입 점검', () => {
  // Log_18 종료 상태에서 앱 재시작 후 이어서 진행
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_19', { noReset: true });

  test('Log_19-1. 앱 재시작 > 이름/주민번호/통신사 입력 > MO 인증 > 카드PW/간편번호 입력 > 앱 재시작 > 설정 자동로그인 OFF > 앱 재시작 > 간편번호 입력 > 홈 화면 진입', async (t) => {
    let homePageShown = false;
    try {
      // ── 1단계: 앱 재시작 후 초기 등록 ─────────────────────────────
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 이름 입력
      const nameInput = ctx.driver.$('id=com.lcacApp:id/editTextName');
      await nameInput.waitForDisplayed({ timeout: 10000 });
      await nameInput.click();
      await nameInput.setValue(userName);

      const kbConfirmBtn = ctx.driver.$('android=new UiSelector().text("확인")');
      if (await kbConfirmBtn.isExisting()) await kbConfirmBtn.click();

      // 생년월일 입력
      const birthInput = ctx.driver.$('id=com.lcacApp:id/editTextBirth');
      await birthInput.waitForDisplayed({ timeout: 5000 });
      await birthInput.click();
      await birthInput.setValue(userBirth);

      // 성별 입력 (주민번호 뒷자리 첫 번째: 1=남, 2=여)
      await ctx.driver.pressKeyCode(sex === '1' ? 8 : 9);

      // 통신사 선택
      const carrierOption = ctx.driver.$(`android=new UiSelector().text("${mobile}")`);
      await carrierOption.waitForDisplayed({ timeout: 10000 });
      await carrierOption.click();

      // 인증요청 버튼 클릭
      const requestAuthBtn = ctx.driver.$('id=com.lcacApp:id/buttonRequestAuth');
      await requestAuthBtn.waitForDisplayed({ timeout: 10000 });
      await requestAuthBtn.click();

      // 휴대폰 인증 동의
      const termsBtn = ctx.driver.$('id=com.lcacApp:id/bt_bottom_sheet_mobile_phone_terms_auth');
      await termsBtn.waitForDisplayed({ timeout: 10000 });
      await termsBtn.click();

      // 인증 안내 확인
      const confirmBottomSheet = ctx.driver.$('id=com.lcacApp:id/buttonBottomSheet');
      await confirmBottomSheet.waitForDisplayed({ timeout: 10000 });
      await confirmBottomSheet.click();

      // MO 문자 전송 후 로카앱 복귀
      await doMoAuthSend(ctx.driver);

      // 카드 비밀번호 입력
      await enterCardPw(ctx.driver, cardpw);

      // 간편번호 2회 입력 (신규 설정)
      await enterSimplePin(ctx.driver, simplePin);

      // 지문인증 팝업 취소 (노출 시)
      const cancelBiometric = ctx.driver.$('id=com.samsung.android.biometrics.app.setting:id/button_cancel');
      if (await cancelBiometric.isExisting()) await cancelBiometric.click();
      await ctx.driver.pause(1000);

      // ── 2단계: 앱 재시작 > 전체메뉴 > 설정 > 자동로그인 OFF ───────
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');

      // 홈 화면(하단 네비게이션) 완전 로딩 대기 후 전체메뉴 클릭
      const homeFooter = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/main_footer")');
      await homeFooter.waitForDisplayed({ timeout: 20000 });
      await ctx.driver.pause(10000);

      // 전체메뉴 좌표 클릭
      await ctx.driver.action('pointer', { parameters: { pointerType: 'touch' } })
        .move({ duration: 0, x: 1007, y: 170 }).down({ button: 0 }).pause(50).up({ button: 0 }).perform();
      await ctx.driver.pause(5000);

      // 설정 좌표 클릭
      await ctx.driver.action('pointer', { parameters: { pointerType: 'touch' } })
        .move({ duration: 0, x: 1002, y: 164 }).down({ button: 0 }).pause(50).up({ button: 0 }).perform();
      await ctx.driver.pause(5000);

      // 자동로그인 체크박스 ON이면 OFF로 변경
      const autoLoginCheckbox = ctx.driver.$('id=com.lcacApp:id/cb_auto_login');
      await autoLoginCheckbox.waitForDisplayed({ timeout: 10000 });
      if ((await autoLoginCheckbox.getAttribute('checked')) === 'true') {
        await autoLoginCheckbox.click();
      }

      // 자동로그인 설정 해제 확인 팝업 > 확인 버튼
      const autoLoginConfirmBtn = ctx.driver.$('id=com.lcacApp:id/bt_loca_confirm');
      await autoLoginConfirmBtn.waitForDisplayed({ timeout: 10000 });
      await autoLoginConfirmBtn.click();
      await ctx.driver.pause(1000);

      // ── 3단계: 앱 재시작 > 간편번호 입력 > 홈 화면 진입 ───────────
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(2000);

      // 간편번호 입력 (자동로그인 OFF 상태 → 간편번호 로그인 화면)
      for (const digit of simplePin) {
        const key = ctx.driver.$(`//android.widget.ImageView[@content-desc="${digit}"]`);
        await key.waitForDisplayed({ timeout: 5000 });
        await key.click();
      }
      await ctx.driver.pause(1000);

      // 홈 화면 진입 확인
      const homeNavBtn = ctx.driver.$('//androidx.compose.ui.platform.ComposeView[@resource-id="com.lcacApp:id/main_footer"]/android.view.View/android.view.View[1]');
      await homeNavBtn.waitForDisplayed({ timeout: 15000 });
      homePageShown = (await homeNavBtn.getAttribute('clickable')) === 'true';
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(homePageShown, '간편번호 입력 후 홈 화면이 노출되지 않음');
  });
});
