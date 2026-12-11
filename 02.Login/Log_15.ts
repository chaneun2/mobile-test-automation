import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMoAuthStart, doMoAuthSend, enterCardPw, enterSimplePin } from '../00.Common/common.js';

const { name: userName, birth: userBirth, sex, mobile, cardpw, pw: simplePin } = await getUserInfo();

describe('로그인 > 자동 로그인 OFF 후 지문 팝업 노출', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_15', { noReset: true });

  test('Log_15-1. 로그인 > 자동 로그인 OFF 후 지문 팝업 노출', async (t) => {
    let fingerprintPopupShown = false;
    try {
      // ── STEP 1. 앱 초기화 ────────────────────────────────────────────────
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.execute('mobile: clearApp', { appId: 'com.lcacApp' });
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(3000);

      // 초기 팝업 처리 (서비스 동의, 알림 권한)
      const agreePopup = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/layoutContent")');
      if (await agreePopup.isExisting() && await agreePopup.isDisplayed()) {
        await ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")').click();
        await ctx.driver.pause(5000);
      }
      const notiAllow = ctx.driver.$('android=new UiSelector().resourceId("com.android.permissioncontroller:id/permission_allow_button")');
      if (await notiAllow.isExisting() && await notiAllow.isDisplayed()) { await notiAllow.click(); await ctx.driver.pause(500); }
      const permView = ctx.driver.$('android=new UiSelector().className("android.view.View").instance(1)');
      if (await permView.isExisting() && await permView.isDisplayed()) { await permView.click(); await ctx.driver.pause(5000); }
      const notiAllow2 = ctx.driver.$('android=new UiSelector().resourceId("com.android.permissioncontroller:id/permission_allow_button")');
      if (await notiAllow2.isExisting() && await notiAllow2.isDisplayed()) { await notiAllow2.click(); await ctx.driver.pause(500); }

      // ── STEP 2. 본인인증 + 휴인증 (MO 인증) ─────────────────────────────
      await doMoAuthStart(ctx.driver, { name: userName, birth: userBirth, sex, mobile });
      await doMoAuthSend(ctx.driver);
      await ctx.driver.pause(2000);

      // ── STEP 3. 카드 비밀번호 입력 ───────────────────────────────────────
      const cardPwKey = ctx.driver.$('android=new UiSelector().description("1")');
      await cardPwKey.waitForDisplayed({ timeout: 20000 });
      await enterCardPw(ctx.driver, cardpw);
      await ctx.driver.pause(1000);

      // ── STEP 4. 간편번호 설정 (2회 자동 입력) ───────────────────────────
      // enterSimplePin 내부가 ImageView 한정 XPath를 쓰므로 동일 셀렉터로 대기
      const pinKey = ctx.driver.$('//android.widget.ImageView[@content-desc="1"]');
      await pinKey.waitForDisplayed({ timeout: 30000 });
      await enterSimplePin(ctx.driver, simplePin);
      await ctx.driver.pause(1000);

      // ── STEP 5. 지문 등록 스킵 ──────────────────────────────────────────
      const skipBiometric = ctx.driver.$('id=com.samsung.android.biometrics.app.setting:id/button_negative');
      const biometricShown = await skipBiometric.waitForDisplayed({ timeout: 15000 }).then(() => true).catch(() => false);
      if (biometricShown) {
        await skipBiometric.click();
        await ctx.driver.pause(1000);
      }

      // ── STEP 6. 홈 화면 대기 ────────────────────────────────────────────
      const homeScreen = ctx.driver.$('id=com.lcacApp:id/vp_main');
      await homeScreen.waitForDisplayed({ timeout: 30000 });

      // ── STEP 6-1. 앱 재실행 → 홈 화면 재진입 (자동 로그인 ON 상태) ──────
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(3000);
      await homeScreen.waitForDisplayed({ timeout: 15000 });

      // ── STEP 7. 메뉴 > 설정 > 자동 로그인 OFF ───────────────────────────
      // 메뉴 버튼 (instance(19) 우선, 실패 시 헤더 XPath 폴백)
      const menuBtn = ctx.driver.$('android=new UiSelector().className("android.view.View").instance(19)');
      await menuBtn.waitForDisplayed({ timeout: 10000 });
      await menuBtn.click();
      await ctx.driver.pause(1500);

      // 설정 메뉴 탭
      const settingsMenu = ctx.driver.$('android=new UiSelector().text("설정")');
      await settingsMenu.waitForDisplayed({ timeout: 10000 });
      await settingsMenu.click();
      await ctx.driver.pause(1000);

      // 자동 로그인 체크박스 — ON 상태면 클릭하여 OFF 전환
      const autoLoginCb = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/cb_auto_login")');
      await autoLoginCb.waitForDisplayed({ timeout: 10000 });
      if ((await autoLoginCb.getAttribute('checked')) === 'true') {
        await autoLoginCb.click();
        await ctx.driver.pause(500);
        // 자동 로그인 해제 확인 팝업
        const confirmBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
        await confirmBtn.waitForDisplayed({ timeout: 10000 });
        await confirmBtn.click();
        await ctx.driver.pause(500);
      }

      // ── STEP 8. 앱 재실행 ────────────────────────────────────────────────
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.pause(500);
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(3000);

      // ── STEP 9. 간편번호 키패드 → 뒤로가기 (안 먹히면 X 버튼 클릭) ────
      const pinLoginKey = ctx.driver.$('android=new UiSelector().description("1")');
      await pinLoginKey.waitForDisplayed({ timeout: 15000 });
      await ctx.driver.pressKeyCode(4); // Android Back key
      await ctx.driver.pause(1000);

      // 뒤로가기 후에도 키패드가 남아있으면 X(닫기) 버튼 클릭
      const pinStillShown = await pinLoginKey.isDisplayed().catch(() => false);
      if (pinStillShown) {
        const closeBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/iv_top_close")');
        if (await closeBtn.isExisting().catch(() => false)) {
          await closeBtn.click();
        } else {
          // 대체: 콘텐츠 설명 "닫기" 버튼
          const closeDescBtn = ctx.driver.$('android=new UiSelector().description("닫기")');
          if (await closeDescBtn.isExisting().catch(() => false)) {
            await closeDescBtn.click();
          }
        }
        await ctx.driver.pause(1000);
      }

      // ── STEP 10. 다른 로그인 방법 → 지문 버튼 클릭 ─────────────────────
      const otherLoginBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/tv_other_login")');
      await otherLoginBtn.waitForDisplayed({ timeout: 10000 });
      await otherLoginBtn.click();
      await ctx.driver.pause(1000);

      const fingerBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/ll_login_select_finger")');
      await fingerBtn.waitForDisplayed({ timeout: 10000 });
      await fingerBtn.click();
      await ctx.driver.pause(1000);

      // 기대결과: 지문 팝업 노출되어야 함
      const fingerprintPopup = ctx.driver.$('android=new UiSelector().resourceId("com.samsung.android.biometrics.app.setting:id/id_prompt_dialog")');
      await fingerprintPopup.waitForDisplayed({ timeout: 15000 });
      fingerprintPopupShown = await fingerprintPopup.isDisplayed();
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(fingerprintPopupShown, '지문 버튼 클릭 후 지문 팝업이 노출되지 않음');
  });
});
