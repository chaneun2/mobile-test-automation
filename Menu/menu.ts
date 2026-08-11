import { readFileSync } from 'fs';
import { homedir } from 'os';
import { test, describe } from 'node:test';
import assert from 'node:assert';

import { useDriver } from '../base.js';

describe('전체메뉴 테스트', () => {
  const { ctx, captureFailure } = useDriver();

  test('Menu_01. 홈 > 전체메뉴 랜딩 확인 ', async (t) => {
    try {
      await ctx.driver.$('android=new UiSelector().className("android.view.View").instance(7)').click();
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  test('Menu_02. 전체메뉴 > ME 랜딩 확인 ', async (t) => {
    try {
      await ctx.driver.$('android=new UiSelector().className("android.widget.Image").instance(4)').click();
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

    test('Menu_03. 전체메뉴 > 고객센터 랜딩 확인 ', async (t) => {
    try {
        await ctx.driver.back() // me페이지 이동 후 back 실행 
        await ctx.driver.$('android=new UiSelector().description("고객지원")').click();
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

      test('Menu_04. 전체메뉴 > 고객센터 > 고객지원 랜딩 확인 ', async (t) => {
    try {
        await ctx.driver.$('android=new UiSelector().className("android.widget.Image").instance(4)').click();
    } catch (err) {
      await captureFailure(t.name);
      throw err;
    }
  });

  });