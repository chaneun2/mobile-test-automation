import { readFileSync } from 'fs';
import { homedir } from 'os';
import { test, describe } from 'node:test';
import assert from 'node:assert';

import { useDriver } from '../base.js';
import { runNaverShopping } from './naver-shopping.js';

describe('네이버 쇼핑 결제 플로우', () => {
  const { ctx, captureFailure } = useDriver(() => runNaverShopping());

  test('로카페이 결제하기 버튼 클릭', async (t) => {
    try {
      await ctx.driver.$('android=new UiSelector().text("결제하기")').click();
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('간편번호 입력', async (t) => {
    try {
      const raw = readFileSync(`${homedir()}/Desktop/test.txt`, 'utf-8');
      const password = raw.match(/password:\s*(\d+)/)?.[1] ?? '';
      assert.ok(password, 'test.txt에서 password 값을 찾을 수 없어요');

      for (const digit of password) {
        await ctx.driver.$(`~${digit}`).click();
      }
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('결제 완료 확인', async (t) => {
    try {
      await ctx.driver.$('android=new UiSelector().text("확인")').click();
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

//   test('롯데카드 앱 이용내역 확인', async (t) => {
//     try {
//       await ctx.driver.activateApp('com.lcacApp');
//       await ctx.driver.$('android=new UiSelector().className("android.view.View").instance(7)').click();
//       await ctx.driver.$('//*[contains(@text,"이용내역(매출전표)") or contains(@content-desc,"이용내역(매출전표)")]').click();
//     } catch (err) {
//       await captureFailure(t.name);
//       throw err;
//     }
//   });
});
