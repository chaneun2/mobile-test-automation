import { test, describe } from 'node:test';
import { useDriver } from '../base.js';

describe('카드신청프로세스', () => {
  const { ctx, captureFailure } = useDriver();

  test('1. 앱 실행 > 전체메뉴 > 신용카드 메뉴 진입', async (t) => {
    try {
      await ctx.driver.activateApp('com.lcacApp');
      await ctx.driver.pause(5000);
      await ctx.driver.$('android=new UiSelector().className("android.view.View").instance(7)').click();

      // 전체메뉴 내 스크롤하며 '신용카드' 찾아서 클릭
      const { width: sw, height: sh } = await ctx.driver.getWindowSize();
      const cx = Math.round(sw / 2);

      await ctx.driver.waitUntil(async () => {
        const el = ctx.driver.$('~신용카드');
        if (await el.isDisplayed()) return true;
        await ctx.driver.action('pointer', { parameters: { pointerType: 'touch' } })
          .move({ duration: 0,   x: cx, y: Math.round(sh * 0.8) })
          .down({ button: 0 })
          .move({ duration: 600, x: cx, y: Math.round(sh * 0.2) })
          .up({ button: 0 })
          .perform();
        return false;
      }, { timeout: 20000, interval: 1200 });
      await ctx.driver.$('~신용카드').click();
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('2. 신용카드 선택 (브랜드페이지 > 카드 선택)', async (t) => {
    try {
      await ctx.driver.$('android=new UiSelector().text("내멋대로 내맘대로 카드라이프 디지로카 City Edition")').click();
      const { width: sw, height: sh } = await ctx.driver.getWindowSize();
      const cx = Math.round(sw / 2);
      const target = 'android=new UiSelector().text("크게 쓰면 할인율이 배가 되는 디지로카 Las Vegas 국내외 가맹점 최대 2% 할인 ※ 최대 10만원 할인 가능 무이자 할부 2~3개월")';

      await ctx.driver.waitUntil(async () => {
        const el = ctx.driver.$(target);
        if (await el.isDisplayed()) return true;
        await ctx.driver.action('pointer', { parameters: { pointerType: 'touch' } })
          .move({ duration: 0,   x: cx, y: Math.round(sh * 0.8) })
          .down({ button: 0 })
          .move({ duration: 600, x: cx, y: Math.round(sh * 0.2) })
          .up({ button: 0 })
          .perform();
        return false;
      }, { timeout: 20000, interval: 1200 });
      await ctx.driver.$(target).click();
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

    test('3. 카드신청 선택 > ', async (t) => {
    try {
      await ctx.driver.$('android=new UiSelector().text("카드 신청")').click(); // 카드 브랜드 페이지 > '카드신청' 버튼 선택 
      await ctx.driver.$('android=new UiSelector().text("MASTER20,000원")').click(); // '해외결제 MASTER 선택'
      await ctx.driver.$('android=new UiSelector().resourceId("btn_CD_5_3S_btn_03")').click(); // '다음'버튼

      

    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

});
