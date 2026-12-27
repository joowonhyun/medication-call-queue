# 연락 결과와 다음 약 확인 설계

2026-12-27 확정. 구현과 문서 반영을 마쳤다.

## 목적

과제가 검증하려는 것은 "담당자의 개입이 환자의 복약 순응도를 바꾸는가"다. 지금 화면은 두 가지를 모른다.

- "먹었음" 하나에 "이미 먹었는데 기록만 빠짐"과 "전화받고 먹음"이 섞인다 (`SlotRow.tsx:51`).
- 연락한 뒤 다음 약을 환자가 스스로 챙겼는지 볼 수 없다 (`todayLogs.ts:8`이 오늘만 본다).

## 범위

| 한다 | 하지 않는다 |
|---|---|
| "확인 필요" 슬롯의 연락 결과 구분 | 진통제 카드 변경 (정해진 약 시각이 없어 "다음 약"이 없다) |
| 가장 최근 연락의 다음 약 결과 한 줄 | 통계 차트, 기간별 순응도 집계 |
| 어제와 오늘 이틀치 데모 기록 | 백엔드, SSE ([발전 계획](../../ROADMAP.md) 3, 4단계) |

## 화면

- `UNVERIFIED` 슬롯: "전화받고 먹었어요", "이미 먹었대요", "건너뜀", "연락 안 됨"을 2x2로 놓는다. 어느 쪽이든 탭 수는 지금과 같다.
- `DUE` 슬롯: "먹었음", "건너뜀" 그대로 둔다. 알람이 일하는 시간이라 연락 결과가 아니다.
- 닫힌 슬롯의 메모에 "전화 후 복용" 또는 "이미 복용함"을 보인다.
- ADHD 카드 아래에 한 줄을 보인다. 정렬, 등급, 요약 타일에는 영향을 주지 않는다.

| 결과 | 문구 예 |
|---|---|
| `SELF_TAKEN` | 어제 19:00 약 연락 뒤, 오늘 08:00 약은 스스로 먹음 |
| `SELF_SKIPPED` | 어제 19:00 약 연락 뒤, 오늘 08:00 약은 스스로 건너뜀 |
| `NO_SELF_RECORD` | 어제 19:00 약 연락 뒤, 오늘 08:00 약은 스스로 남긴 기록 없음 |

앞의 시각은 연락한 시각이 아니라 연락이 닫은 슬롯이다. 뒤의 시각을 함께 적는 것은 다음 약이 어제 약일 때 오늘 약으로 읽히지 않게 하려는 것이다. 그제 마지막 약에 연락했으면 다음 약이 어제이므로 "그제"까지 쓴다.

## 데이터

`DoseLog`에 선택 필드 하나를 더한다.

```ts
contactOutcome?: 'TAKEN_ON_CALL' | 'ALREADY_TAKEN'; // 확인 필요 슬롯을 TAKEN으로 닫을 때만
```

- 기록은 한 건 그대로라 낙관적 반영, 롤백, 실행 취소를 고치지 않는다.
- "이미 먹었대요"는 실제 복용 시각을 모른다. 이때 `at`은 처리 시각이며, 화면에 복용 시각으로 보이지 않는다. `types.ts:9` 주석을 이에 맞게 고친다.

## 판정

`model/followUp.ts`의 순수 함수 `resolveFollowUp(patient, logs, now)`가 결과 또는 `null`을 돌려준다.

1. **연락**: `source`가 `CAREGIVER`이고, `TAKEN` 또는 `SKIPPED`이며, `at`이 슬롯 시각 + 유예 60분 이후인 기록. `UNREACHED`는 환자와 닿지 않았으므로 연락으로 치지 않는다.
2. 가장 최근 연락 하나만 본다. 없으면 `null`.
3. **다음 약**: 연락이 닫은 슬롯의 바로 다음 슬롯. 그날 마지막 슬롯이었으면 다음 날 첫 슬롯.
4. 다음 약의 유예가 끝나지 않았으면 `null`.
5. 다음 약에 `PATIENT`의 `TAKEN`이 있으면 `SELF_TAKEN`, `SKIPPED`가 있으면 `SELF_SKIPPED`, 둘 다 없으면 `NO_SELF_RECORD`. 담당자가 대신 남긴 기록은 스스로 한 것으로 치지 않는다.

날짜 계산은 `shared/clock/time.ts`의 함수만 쓴다. `model/assessment/`는 고치지 않는다.

## 데모 데이터

- 난수를 (환자, 앱을 연 날에서 며칠 떨어졌는지, 슬롯)마다 따로 뽑는다. 진통제는 슬롯 없이 앞의 둘로 뽑는다. 보는 시각과 날짜를 옮겨도 이미 본 기록은 바뀌지 않고, 언제 열어도 첫 화면이 같다.
  - 날짜 자체로 뽑으면 첫 화면이 여는 날마다 달라진다. 이레 동안 열어 본 조치 필요 인원이 날짜 기준은 6, 7, 6, 7, 6, 4, 3명, 떨어진 일수 기준은 매일 6명이었다(시드 42, 임시 복사본에서 측정).
  - 기준일은 `clockStore`의 `base`에 한 번만 담는다. "초기화"도 `base`로 돌아간다.
- ADHD는 보고 있는 날과 그 전날, 진통제는 보고 있는 날만 만든다.
- 시간만 옮겨도 다시 만든다. 지금은 날이 바뀔 때만 만들어(`TimeControls.tsx:31`) 다음 약이 전부 기록 없음으로 나온다.
- 담당자가 화면에서 닫은 (환자, 날짜, 슬롯)에는 데모 기록을 넣지 않는다.
- 데모의 담당자 기록을 유예가 끝난 뒤로 옮긴다. 지금은 알람 직후에 찍혀 연락으로 볼 수 없다. 이렇게 하면 세 결과가 자연히 생겨 고정 사례 환자를 따로 만들지 않아도 된다.
- 시드는 2143을 쓴다. 첫 화면의 조치 필요 6명과 완료 4명이 전과 같고, 기록 없음, 스스로 먹음, 스스로 건너뜀이 4위, 7위, 9위에 나온다. 이틀 전부터 사흘 뒤까지 옮기면 조치 필요는 5~8명이다. 스스로 챙긴 환자가 아래로 가는 것은 큐의 원칙대로다.

### 함정: 합칠 때 순서

지금은 `[...demoLogs(next), ...mine]`으로 이어 붙인다 (`TimeControls.tsx:36`). 진통제의 "확인함 이후 새 복용"은 배열 순서로 판정하므로(`painkiller.ts`의 `lastAckIdx`), 시간 이동으로 새로 생긴 복용이 "확인함"보다 앞에 놓이면 새 위반이 확인된 것으로 읽혀 큐에서 가라앉는다. 임시 복사본에서 재현했다. 확인함 뒤 새 복용을 더한 위반 환자 2명이 정렬 없이는 모두 숨고, 정렬하면 모두 다시 올라왔다.

합친 뒤 `at`으로 안정 정렬한다. `at`이 같은 화면 기록끼리는 누른 순서가 유지된다.

## 바뀌는 파일

| 파일 (`src/features/medication/` 기준) | 바꿀 것 |
|---|---|
| `model/types.ts` | `contactOutcome` 추가, `at` 주석 |
| `model/followUp.ts` (새 파일) | `resolveFollowUp` |
| `model/formatFollowUp.ts` (새 파일) | 결과를 문구로 바꾸는 `formatFollowUp` |
| `components/SlotRow.tsx` | 버튼 2x2, 닫힌 슬롯 메모 |
| `components/PatientCard.tsx`, `PatientQueuePanel.tsx`, `DashboardContent.tsx` | 한 줄 표시와 값 전달 |
| `hooks/useFollowUps.ts` | 환자별 `followUp` 계산 |
| `mocks/mockLogs.ts`, `demoScenarios.ts`, `demoData.ts` | 고정 난수, 이틀치, 병합 함수 |
| `stores/clockStore.ts` | 앱을 연 날 `base` |
| `components/Dashboard.tsx`, `TimeControls.tsx` | `base` 전달, 매 이동마다 병합 함수 호출 |

문서는 README의 버튼 설명, 테스트 수, 스크린샷과 DECISIONS의 도즈 상태도를 함께 고친다.

## 검증

- `resolveFollowUp`: 세 결과, 연락 없음, 유예 전, 같은 날 다음 슬롯, 다음 날 첫 슬롯, 대리 기록 제외, 연락 안 됨 제외, 서머타임 전환일.
- 데모 데이터: 시각과 날짜를 옮겨도 같은 (환자, 날짜, 슬롯)의 기록이 같다. 담당자가 닫은 슬롯에 데모 기록이 겹치지 않는다.
- 병합 순서: 확인함 이후 시간 이동으로 생긴 복용 위반이 다시 "조치 필요"로 올라온다. 정렬을 빼면 이 테스트가 실패하는 것까지 확인한다.
- 버튼 문구를 고정한 `SlotRow.test.tsx:17`과 `PatientCard.test.tsx:21`을 고친다. "앵커의 오늘 안"을 고정한 `mockGenerators.test.ts`와 `timezone.test.ts`는 어제까지로 넓힌다. `TimeControls.test.tsx`의 "시간만 옮길 때는 기록을 건드리지 않는다"는 "이미 본 기록과 담당자 기록이 그대로다"로 바꾼다.
- 390px 브라우저에서 목록을 내리며 세 결과가 모두 보이는지, "전화받고 먹었어요" 뒤 "+1일"로 한 줄이 나타나는지, 실행 취소와 저장 실패 롤백이 그대로인지 확인한다.

## 한계

이 한 줄은 연락 뒤에 일어난 일이지 연락 덕분이라는 증거가 아니다. 담당자는 상태가 나쁜 환자에게만 전화하므로 저절로 나아진 것과 구분되지 않는다. 효과를 말하려면 연락하지 않은 비교군이 필요하고, 이 화면은 그 비교에 쓸 기록을 남기는 데까지만 한다.

## 구현 순서

`feat/contact-outcome` 브랜치에서 진행한다. 단계마다 실패하는 테스트를 먼저 쓰고, `pnpm typecheck && pnpm lint && pnpm test`가 EXIT 0일 때 커밋한다.

### 1. 버튼 (눌러 볼 수 있는 화면 먼저)

- `types.ts`에 `contactOutcome`, `SlotRow.tsx`에 2x2 버튼과 닫힌 슬롯 메모를 넣는다. `useDoseRecorder`의 `DoseEntry`는 `DoseLog`에서 파생되므로 고칠 것이 없다.
- 테스트: `UNVERIFIED`의 버튼 네 개, `DUE`의 버튼 두 개, 두 결과가 각각 맞는 `contactOutcome`으로 기록되는지.
- 확인: 390px 브라우저에서 글자가 잘리지 않고, 실행 취소와 실패 롤백이 된다.

### 2. 이틀치 데모 기록

- `clockStore`: `base: number`를 더한다.
- `mockLogs.ts`: `generateLogs(patients, now, base, seed = 2143): DoseLog[]`.
- `demoData.ts`: `demoLogs(now, base)`, `mergeLogs(demo, mine): DoseLog[]`(겹치는 슬롯 제거 후 `at` 안정 정렬).
- `Dashboard.tsx`와 `TimeControls.tsx`가 이를 쓴다. 이동할 때마다 `seed`를 부르므로, 실행 취소 토스트는 시간을 옮기는 순간 닫힌다. 지금은 날짜를 옮길 때만 그렇다.
- 테스트: 첫 화면 조치 필요 6명, 시각을 옮겨도 같은 기록, 겹침 없음, 확인함 뒤 새 위반이 다시 올라옴(정렬을 빼서 실패하는 것까지 확인).

### 3. 다음 약 한 줄

- `followUp.ts`: `resolveFollowUp(patient, logs, now): FollowUp | null`, `FollowUp = { result: 'SELF_TAKEN' | 'SELF_SKIPPED' | 'NO_SELF_RECORD'; contactAt: number; contactSlot: string; nextDay: number; nextSlot: string }`.
- `formatFollowUp.ts`: `formatFollowUp(followUp, now): string`. 결과의 종류와 문구는 `followUp.ts`의 표 하나에서 정한다.
- `useFollowUps`가 문장으로 바꾼 `followUps: Map<string, string>`을 만들고 카드까지 내려 준다. 카드는 그리기만 한다.
- 이틀보다 오래된 연락은 다음 약의 데모 기록이 없으므로 `null`로 둔다. 기록 없음으로 단정하지 않는다.
- 확인: 3슬롯 환자에게 "전화받고 먹었어요"를 누르고 "+1일"로 옮기면 카드에 한 줄이 나온다.

### 4. 문서

- README의 버튼 설명, 테스트 수, 화면 사진과 실행 취소 GIF, DECISIONS의 상태도와 "대리 기록" 항목을 고친다. "한계"의 내용을 DECISIONS에도 적는다.
