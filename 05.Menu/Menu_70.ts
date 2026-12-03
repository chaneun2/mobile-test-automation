import { describe } from 'node:test';
import { useDriver } from '../base.js';
// import { enterFullMenu, tapMenuItemOnce } from './app_menu.js';

describe('전체메뉴 > 혜택 > 디지로카 트래블', () => {
  useDriver('Menu_70');
  // 항공 메뉴 미노출 처리로 인해 비활성화
  // retryTest('Menu_70. 항공 진입 확인', ...)
});
