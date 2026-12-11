// import { test, describe } from 'node:test';
// import { useDriver } from '../base.js';
//
// describe('로그인 > 로그인(생체) (iOS) > 잠금 화면', () => {
//   const { captureFailure, captureSuccess } = useDriver('Log_21', { noReset: true });
//
//   test('Log_21-1. 로그인 > 로그인(생체) (iOS) > 잠금 화면', async (t) => {
//     try {
//       // 선행 조건: 생체인증(iOS) 설정된 상태
//       // ※ iOS 전용 테스트 — Android 기기에서는 실행 불가
//       // 1. 앱 실행
//       // 2. 생체 인증 사이트 노출 상태 > 단말 화면 잠금 > 단말 화면 ON
//       // 기대결과: 간편번호 키패드 노출 및 [로그인] 버튼 정상동작되어야 함
//       await captureSuccess(t.name);
//     } catch (err) {
//       await captureFailure(t.name);
//       throw err;
//     }
//   });
// });
