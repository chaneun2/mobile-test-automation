# LOCA Android 자동화 — 코드 구조 문서

> 개발자용 기술 문서. 전체 아키텍처, 핵심 모듈, 셀렉터 전략, 실행 흐름을 설명한다.

---

## 1. 기술 스택

| 항목 | 내용 |
|---|---|
| 언어 | TypeScript (ESM, `tsx` 런타임) |
| 테스트 러너 | Node.js 내장 `node:test` (`describe` / `test`) |
| 모바일 자동화 | WebdriverIO v9 + Appium (UiAutomator2 드라이버) |
| 대상 플랫폼 | Android (삼성 갤럭시, `com.lcacApp`) |
| 대시보드 서버 | Express.js (TypeScript) |
| 리포팅 | Teams Graph API, ExcelJS |
| 환경변수 로드 | Node.js 20.6+ `--env-file=.env` |

---

## 2. 디렉토리 구조

```
qa_test/
├── 00.Common/
│   └── common.ts          # 공통 헬퍼 함수 (인증, 키패드, OTP 등)
├── 02.Login/
│   └── Log_01~31.ts       # 로그인 시나리오 TC (각 1파일 = 1 TC)
├── 05.Menu/
│   ├── app_menu.ts        # 전체메뉴 진입·탐색 공통 로직
│   ├── Menu_00.ts         # 앱 초기화 후 최초 등록 TC
│   └── Menu_01~75.ts      # 전체메뉴 항목별 진입 TC
├── dashboard/
│   ├── server.ts          # 대시보드 Express 서버 + 스크립트 실행 관리
│   └── index.html         # 대시보드 UI (SSE 스트리밍, Teams 트리거)
├── reporter/              # 테스트 결과물 (스크린샷·영상·로그) — git 제외
│   ├── Log_01/
│   │   ├── screenshots/   # PASS 스크린샷 + 로그
│   │   └── failures/      # FAIL 스크린샷 + 영상 + 로그
│   └── Menu_01/ ...
├── base.ts                # useDriver() — 세션·훅·아티팩트 관리 핵심
├── user-input.ts          # 테스트 계정 정보 로드 (파일 or CLI 입력)
├── utils/testHelper.ts    # runStep() 래퍼 (로그 포맷)
├── .env                   # Teams 자격증명 등 비밀값 (git 제외)
└── package.json
```

---

## 3. 핵심 모듈

### 3-1. `base.ts` — `useDriver(suite, options)`

모든 테스트 파일의 뼈대. 호출하면 WebdriverIO 세션 생성·해제와 훅을 자동으로 등록한다.

```typescript
const { ctx, captureSuccess, captureFailure, retryTest } = useDriver('Log_05', { noReset: true });
```

**반환값**

| 변수 | 타입 | 설명 |
|---|---|---|
| `ctx.driver` | `Browser` | WebdriverIO 드라이버 인스턴스 |
| `captureSuccess(name)` | `async fn` | PASS 스크린샷 + 로그 저장 |
| `captureFailure(name)` | `async fn` | FAIL 스크린샷 + 영상 + 로그 저장 |
| `retryTest(name, fn)` | `fn` | 1회 자동 재시도 (`test()` 래퍼) |

**옵션**

| 옵션 | 기본값 | 설명 |
|---|---|---|
| `noReset` | `false` | `true`이면 `beforeEach`에서 앱 재시작 생략 (이전 TC 상태 이어받기) |

**내부 훅 흐름**

```
before       → ensureAppium() → createDriver()
beforeEach   → 앱 재시작(noReset:false 시) → startRecordingScreen()
afterEach    → 녹화 종료 / PASS 스크린샷 자동 저장
after        → deleteSession()
```

**`retryTest` 동작**

1차 실패 시 failures 디렉토리 초기화 → 앱 재시작 → 녹화 재시작 → 2차 실행.
2차도 실패하면 FAIL로 최종 처리.

---

**`createDriver()` — Appium 세션 설정**

```typescript
capabilities: {
  platformName: 'Android',
  'appium:automationName': 'UiAutomator2',
  'appium:noReset': true,
  'appium:newCommandTimeout': 600,  // 10분 — pause가 길어도 세션 유지
}
```

**`click()` overwrite** — 모든 `.click()` 호출 전 2초 대기를 삽입해 애니메이션 완료를 보장한다.  
단, 아래 두 플래그가 `true`이면 pause 없이 즉시 클릭한다.

```typescript
isKeypadActive()  // enterCardPw, enterSimplePin 등 연속 숫자 입력 중
isNavActive()     // enterFullMenu, tapMenuItemOnce 등 메뉴 네비게이션 중
```

---

### 3-2. `00.Common/common.ts` — 공통 헬퍼

**주요 함수**

| 함수 | 설명 |
|---|---|
| `ensureAppium()` | Appium 서버 미실행 시 자동 시작 (최대 30초 대기) |
| `doMoAuthStart(driver, info)` | 이름·생년월일·통신사 입력 → 인증요청까지 |
| `doMoAuthSend(driver)` | SMS 앱에서 전송 버튼 클릭 → 로카앱 복귀 |
| `doMobilePhoneAuth(driver, info)` | 본인인증 화면(이름·주민번호·통신사) |
| `enterCardPw(driver, cardpw)` | 카드 비밀번호 숫자 키패드 입력 |
| `enterSimplePin(driver, pin)` | 간편번호 2회 입력 (등록용) |
| `enterSecureKeypadText(driver, text)` | 영문·숫자·특수문자 보안키패드 입력 |
| `getLatestOtpFromSms(driver, sender)` | SMS DB에서 OTP 추출 (폴링) |
| `getLatestOtpFromNotification(driver, keyword)` | 알림(dumpsys)에서 OTP 추출 |
| `setNavActive(bool)` / `isNavActive()` | 네비게이션 중 click 2초 pause 억제 플래그 |

**`SECURE_KEYPAD_SPECIAL_CHAR_MAP`**  
보안키패드의 content-desc가 한글 레이블로 되어 있어 `!` → `느낌표`, `@` → `골뱅이` 등으로 매핑한다.

---

### 3-3. `user-input.ts` — 테스트 계정 정보

환경변수 `USER_INFO_FILE`이 설정되어 있으면 JSON 파일에서 로드, 없으면 CLI로 대화형 입력.

```typescript
const { name, birth, sex, mobile, cardpw, pw, pw2, phone, jumin, cardno, expiry, cvc, userid, userpw, userpw2 }
  = await getUserInfo();
```

| 필드 | 설명 |
|---|---|
| `name` | 사용자 이름 |
| `birth` | 생년월일 6자리 (예: `900101`) |
| `sex` | 성별 (`'1'` = 남, `'2'` = 여) → `pressKeyCode(8/9)` |
| `mobile` | 통신사 텍스트 (예: `'SKT'`, `'LG U+'`) |
| `pw` | 간편번호 (로그인용) |
| `pw2` | 간편번호2 (재설정 테스트용 대체 번호) |
| `cardpw` | 카드 비밀번호 |
| `jumin` | 주민번호 뒷자리 7자리 |

---

### 3-4. `05.Menu/app_menu.ts` — 전체메뉴 공통 로직

**`enterFullMenu(driver)`**  
홈화면 → 전체메뉴 버튼 클릭 → "카드" 탭 렌더링 완료 대기.

```
XPath: //androidx.compose.ui.platform.ComposeView[@resource-id="com.lcacApp:id/cv_main_header"]
       /android.view.View/android.view.View/android.view.View[4]
```

버튼 클릭 후 `pause(1500)` → `"카드"` 탭 waitForDisplayed → `"내 카드 실적·혜택"` waitForExist 순서로 렌더링을 검증한다.

**`DESC_MAP` — content-desc 매핑 테이블**

전체메뉴 항목의 표시명(코드에서 쓰는 키)과 앱의 실제 `content-desc` 값이 다를 때 매핑한다.  
앱 리뉴얼로 UI 텍스트가 바뀌면 이 테이블만 업데이트하면 된다.

```typescript
const DESC_MAP: Record<string, string> = {
  '결제계좌 변경': '결제계좌 조회·변경, 계좌변경',
  '로카파트너스':  '로카파트너스, 내 카드값 해결 방법',
  // ...
};
```

**`findNative(driver, item, maxScroll)`**  
① 맨 위로 스크롤 → UiScrollable로 아래 방향 탐색  
② 직접 셀렉터 4종(`description` / `descriptionContains` / `text` / `textContains`) 순서로 시도  
③ 모두 실패 → `null` 반환 → 호출부에서 `throw` → `retryTest`가 앱 재시작 후 재시도

**`tapMenuItemOnce(driver, tab, item)`**  
`findNative` → 클릭 → ProgressBar 사라질 때까지 폴링 대기.  
Menu_XX.ts 파일에서 사용 (스크린샷 없이 진입만 확인).

**`navigateAndCapture(driver, tab, item)`**  
`findNative` → 클릭 → 스크린샷 저장 → 뒤로가기 → 전체메뉴 복귀.  
`menu_test.ts`의 통합 테스트에서 사용.

---

## 4. 테스트 파일 패턴

### 4-1. 로그인 TC — `02.Login/Log_XX.ts`

각 파일이 하나의 TC를 담는다. `noReset: true`로 이전 TC 상태를 이어받는 시나리오 체인 구조.

```typescript
describe('TC 설명', () => {
  const { ctx, captureFailure, captureSuccess } = useDriver('Log_05', { noReset: true });

  test('Log_05-1. 테스트명', async (t) => {
    try {
      // 1. 앱 조작
      await ctx.driver.pause(2000);
      // 2. 검증
      assert.ok(condition, '실패 메시지');
      await captureSuccess(t.name);
    } catch (err) {
      await captureFailure(t.name);
      throw err;  // node:test에 FAIL 전파
    }
  });
});
```

**조건부 팝업 처리 패턴** — 팝업이 항상 뜨지 않을 수 있어 `waitForExist` + `.catch(() => false)` 조합 사용:

```typescript
const exists = await element.waitForExist({ timeout: 5000 }).then(() => true).catch(() => false);
if (exists) { /* 팝업 처리 */ }
```

### 4-2. 메뉴 TC — `05.Menu/Menu_XX.ts`

전체메뉴 항목 진입 확인. `retryTest`로 1회 재시도 보장.

```typescript
describe('전체메뉴 > 카드 > 이용내역', () => {
  const { ctx, captureFailure, retryTest } = useDriver('Menu_01');

  retryTest('Menu_01. 내 카드 실적·혜택 진입 확인', async (t) => {
    try {
      await enterFullMenu(ctx.driver);
      await ctx.driver.pause(3000);
      await tapMenuItemOnce(ctx.driver, '카드', '내 카드 실적·혜택');
    } catch (e) {
      await captureFailure(t.name);
      throw e;
    }
  });
});
```

---

## 5. 셀렉터 전략

| 셀렉터 종류 | 형식 | 사용 상황 |
|---|---|---|
| `resource-id` | `id=com.lcacApp:id/뷰ID` | 고유 ID가 있는 네이티브 뷰 (가장 안정적) |
| `XPath` | `//android.widget.TextView[@text="확인"]` | 텍스트·속성 기반. ComposeView 내부 접근 |
| `UiSelector` | `android=new UiSelector().className("...").instance(N)` | ID 없는 뷰, 인덱스 기반 |
| `UiScrollable` | `android=new UiScrollable(...).scrollIntoView(...)` | 스크롤이 필요한 항목 탐색 |
| `content-desc` | `android=new UiSelector().description("전체 동의")` | 접근성 레이블 기반 (전체메뉴 항목) |

**전체메뉴 버튼** (ComposeView라 content-desc 미노출)
```
//androidx.compose.ui.platform.ComposeView[@resource-id="com.lcacApp:id/cv_main_header"]
/android.view.View/android.view.View/android.view.View[4]
```
> XPath 인덱스는 1-based. Appium Inspector로 확인한 값 그대로 사용.

**숫자 키패드**
```
//android.widget.ImageView[@content-desc="숫자"]
```

**생체인증 취소 버튼** (삼성 시스템 팝업)
```
id=com.samsung.android.biometrics.app.setting:id/button_negative
```

---

## 6. 대시보드 — `dashboard/server.ts`

Express 서버. `npm run dashboard`(`node --env-file=.env --import tsx/esm dashboard/server.ts`)로 실행.

### 주요 API

| 엔드포인트 | 메서드 | 설명 |
|---|---|---|
| `/api/scripts` | GET | 등록된 스크립트 목록 반환 |
| `/api/run/:id` | POST | 스크립트 실행 (SSE로 로그 스트리밍) |
| `/api/stop` | POST | 실행 중인 프로세스 그룹 SIGKILL |
| `/api/reporter` | GET | reporter 폴더 결과 집계 (pass/fail/total) |
| `/api/combined-report` | POST | 엑셀 생성 + Teams 전송 (`?sendTeams=true`) |
| `/api/daily-fail-check` | POST | 누적 fail 수 조회 → 5건 이상이면 `{ abort: true }` |

### 스크립트 등록 구조

```typescript
const SCRIPTS: Record<string, { name: string; cmd: string[]; hidden?: boolean }> = {
  'all:daily': {
    name: '일일점검(로그인+메뉴)_팀즈연동',
    cmd: ['sh', '-c', '...순차 실행 커맨드...'],
  },
  'menu:resume-29': {
    name: '전체메뉴_29번부터 이어서',
    cmd: ['sh', '-c', '...Menu_29~75 순차 실행...'],
  },
};
```

### `all:daily` — 자동 중단 로직

각 TC 실행 후 `_abortChk` 셸 명령으로 `/api/daily-fail-check`를 폴링한다.  
누적 fail이 5건 이상이면 `exit 99`로 중단 (Teams 미전송, 엑셀만 생성).

```typescript
const _t = (file: string) =>
  `node --import tsx/esm ${file}; ${_abortChk}`;
//                                 ↑ 매 TC 후 fail 체크
```

### Teams 전송 트리거 (index.html)

스크립트 완료 이벤트 수신 시 아래 조건이면 `/api/combined-report?sendTeams=true` 호출:

```javascript
if (scriptId === 'all:daily' || scriptId === 'menu:resume-45' || scriptId === 'menu:resume-29') {
  // exitCode === 0 (정상 완료)이면 Teams 전송
  // exitCode === 99 (조기 중단) 또는 null (수동 중지)이면 엑셀만
}
```

---

## 7. reporter 폴더 구조

```
reporter/
  Log_01/
    screenshots/
      Log_01-1._앱_재실행_후_..._2026-11-17_09-30-00.png
      Log_01-1._앱_재실행_후_..._2026-11-17_09-30-00.log
    failures/
      Log_01-1._앱_재실행_후_..._2026-11-17_09-30-00.png
      Log_01-1._앱_재실행_후_..._2026-11-17_09-30-00.mp4
      Log_01-1._앱_재실행_후_..._2026-11-17_09-30-00.log
  Menu_01/
    ...
```

- 폴더 존재 여부 = 해당 TC가 실행됐음
- `screenshots/` = PASS 아티팩트
- `failures/` = FAIL 아티팩트 (스크린샷 + 영상 + 로그)
- 타임스탬프: KST 기준 (`UTC+9`)

---

## 8. 환경변수 (`.env`) — git 제외

```
TEAMS_TENANT_ID=...
TEAMS_CLIENT_ID=...
TEAMS_CLIENT_SECRET=...
TEAMS_CHANNEL_ID=...
USER_INFO_FILE=/path/to/user-info.json   # 선택: CLI 입력 대신 JSON 파일 사용
```

> `.env`는 절대 git에 커밋하지 않는다. Teams 자격증명이 포함되어 있다.

---

## 9. 실행 흐름 요약

```
[대시보드] npm run dashboard
    └── http://localhost:3000
         └── [all:daily 버튼 클릭]
              ├── reporter 초기화 (rm -rf)
              ├── Log_01.ts → Log_02.ts → ... → Log_23.ts   (각 TC 후 fail 5건 체크)
              ├── Menu_00.ts → Menu_01.ts → ... → Menu_75.ts (각 TC 후 fail 5건 체크)
              └── 완료 → /api/combined-report?sendTeams=true
                         └── 엑셀 생성 + Teams HTML 테이블 전송
```

**이어서 실행 시** (`menu:resume-29` 등)  
reporter 초기화 없이 지정 번호부터 실행 → 기존 결과와 합산하여 Teams 전송.

---

## 10. 앱 리뉴얼 대응 체크리스트

앱 UI가 바뀌어 TC가 fail날 때 확인할 항목:

1. **셀렉터 변경** — Appium Inspector로 `resource-id` / XPath / `content-desc` 재확인
2. **전체메뉴 버튼 인덱스** — `android.view.View[N]` 번호 확인 (`[4]`가 현재 기준)
3. **DESC_MAP 업데이트** — `app_menu.ts`의 `DESC_MAP`에서 해당 항목 수정
4. **신규 팝업 처리** — `waitForExist({ timeout }).then(() => true).catch(() => false)` 패턴으로 조건부 추가
