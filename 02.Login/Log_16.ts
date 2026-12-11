// import { test, describe } from 'node:test';
// import { useDriver } from '../base.js';
//
// describe('로그인 > 생체 등록 (iOS)', () => {
//   const { captureFailure, captureSuccess } = useDriver('Log_16', { noReset: true });
//
//   test('Log_16-1. 로그인 > 생체 등록 (iOS)', async (t) => {
//     try {
//       // 선행 조건: 간편번호 설정된 상태
//       // ※ iOS 전용 테스트 — Android 기기에서는 실행 불가
//       // 1. 로그인 페이지 진입
//       // 2. 다른 로그인 방법 > 지문 또는 Face ID 탭 > [로그인] 버튼 탭
//       // 3. 생체인증 등록 페이지 노출 > 생체 등록
//       // 기대결과: 정상적으로 생체인증 등록되고 홈 페이지 노출되어야 함
//       await captureSuccess(t.name);
//     } catch (err) {
//       await captureFailure(t.name);
//       throw err;
//     }
//   });
// });
