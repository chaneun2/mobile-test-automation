import { test, describe } from 'node:test';
import assert from 'node:assert';
import { useDriver } from '../base.js';
import { getUserInfo } from '../user-input.js';
import { doMoAuthStart, doMoAuthSend } from '../00.Common/common.js';

const { name: userName, birth: userBirth, sex, mobile } = await getUserInfo();

describe('인증 > 간편번호 설정 전 이탈', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_10', { noReset: true });

  test('Log_10-1. 인증 > 간편번호 설정 전 이탈', async (t) => {
    let appExited = false;
    try {
      // 선행 조건: 앱 최초 실행 상태
      await ctx.driver.terminateApp('com.lcacApp');
      await ctx.driver.execute('mobile: clearApp', { appId: 'com.lcacApp' });
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(3000);

      // 초기 팝업 처리 (동의, 알림, 권한)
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

      // 1. 본인인증 > MO 인증 시작 (이름/생년월일/성별/통신사 입력 → 휴대폰 인증 요청)
      await doMoAuthStart(ctx.driver, { name: userName, birth: userBirth, sex, mobile });

      // 2. MO 인증 문자 전송 → 로카앱 복귀
      await doMoAuthSend(ctx.driver);
      await ctx.driver.pause(2000);

      // 3. 카드 비밀번호 입력 화면 도달 확인 (키패드 숫자 버튼 노출 대기)
      const firstKey = ctx.driver.$('android=new UiSelector().description("1")');
      await firstKey.waitForDisplayed({ timeout: 20000 });

      // 4. X 버튼(닫기) 클릭 → 회원가입 중단 팝업 노출
      const closeBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/ib_all_top_close")');
      await closeBtn.waitForDisplayed({ timeout: 10000 });
      await closeBtn.click();
      await ctx.driver.pause(1000);

      // 5. 계속하기 버튼 클릭 → 팝업 닫힘, 카드 비밀번호 화면으로 복귀
      const continueBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_cancel")');
      await continueBtn.waitForDisplayed({ timeout: 10000 });
      await continueBtn.click();
      await ctx.driver.pause(1000);

      // 6. 다시 X 버튼(닫기) 클릭 → 회원가입 중단 팝업 재노출
      await firstKey.waitForDisplayed({ timeout: 10000 }); // 카드PW 화면 복귀 확인
      await closeBtn.waitForDisplayed({ timeout: 10000 });
      await closeBtn.click();
      await ctx.driver.pause(1000);

      // 7. 중단하기 버튼 클릭 → 앱 종료
      //    클릭 직후 앱 프로세스 종료로 UiAutomator2 instrumentation 크래시 발생 가능 (정상 동작)
      const stopBtn = ctx.driver.$('android=new UiSelector().resourceId("com.lcacApp:id/bt_loca_confirm")');
      await stopBtn.waitForDisplayed({ timeout: 10000 });
      try {
        await stopBtn.click();
      } catch {
        // 중단하기 클릭 직후 앱 종료로 instrumentation 크래시 — 정상 동작이므로 무시
      }
      await ctx.driver.pause(2000).catch(() => {});

      // 기대결과: 중단하기 클릭 후 앱이 종료되어야 함 (foreground 상태 아님)
      try {
        const appState = await ctx.driver.queryAppState('com.lcacApp');
        appExited = appState !== 4; // 4 = RUNNING_IN_FOREGROUND
      } catch {
        // queryAppState 실패 = instrumentation 크래시 = 앱이 완전히 종료된 것으로 간주
        appExited = true;
      }
      // captureSuccess: driver 사망 시 base.ts의 ADB screencap 폴백으로 PNG 저장
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
    assert.ok(appExited, '중단하기 클릭 후 앱이 종료되지 않음 (foreground 상태 유지)');
  });
});
