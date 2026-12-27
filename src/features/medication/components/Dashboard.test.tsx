import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { Dashboard } from './Dashboard';
import { TAP_LOCK_MS } from '@/features/medication/hooks/useCallResult';
import { demoLogs, demoPatients } from '@/features/medication/mocks/demoData';
import { buildCallQueue } from '@/features/medication/model/callQueue';
import { useClockStore } from '@/features/medication/stores/clockStore';
import { useDoseStore } from '@/features/medication/stores/doseStore';

const names = () => {
  const { now, base } = useClockStore.getState();
  return buildCallQueue(demoPatients, demoLogs(now, base), now).waiting.map((e) => e.patient.name);
};
const unlock = () => act(() => vi.advanceTimersByTime(TAP_LOCK_MS));
const card = () => screen.getByRole('article');
// fireEvent는 fieldset으로 잠긴 버튼에도 이벤트를 쏜다. element.click()은 브라우저처럼 잠긴 버튼을 무시한다.
const press = (label: string) => act(() => within(card()).getByText(label).click());
const uiLogs = () => useDoseStore.getState().logs.filter((l) => l.id.startsWith('ui-log-'));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  useClockStore.setState(({ base }) => ({ now: base }));
  useDoseStore.setState({ logs: [], pendingUndo: null, error: null, failNext: false });
  render(<Dashboard />);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const start = () => fireEvent.click(screen.getByRole('button', { name: '급한 사람부터 전화하기' }));

describe('첫 화면', () => {
  it('무슨 앱인지, 36명 중 몇 명에게 왜 전화하는지부터 말한다', () => {
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('맡은 환자 36명 중 오늘\u00a0전화할 사람은 6명');
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      '2명약을 너무 자주 먹었어요', '4명약을 먹었는지 몰라요', '30명지금은 전화 안 해도 돼요',
    ]);
    expect(screen.queryByRole('article')).toBeNull();
  });

  it('시작 버튼을 두 번 눌러도 가장 급한 사람부터 시작한다. 두 번째 손가락은 새로 나타난 목록에 닿는다', () => {
    const [first, , , , , last] = names();
    start();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(last) }));
    expect(within(card()).getByRole('heading').textContent).toBe(first);
  });
});

describe('Dashboard', () => {
  beforeEach(start);

  it('시작하면 오늘 전화할 사람 수와 가장 급한 사람을 보여 준다', () => {
    expect(names()).toHaveLength(6);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('전화할 사람 6명');
    expect(within(card()).getByRole('heading').textContent).toBe(names()[0]);
    expect(within(card()).getByText('6시간마다 먹을 약을 1시간 30분 만에 또 먹었어요')).toBeTruthy(); // 왜 전화하는지
    expect(within(card()).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      '06:00 먹음', '07:30 너무 일찍 먹음', '09:00 너무 일찍 먹음', '15:00 다음 약', // 시간 줄은 색을 못 봐도 읽힌다
    ]);
    expect(screen.getByText('전화 안 해도 되는 30명 보기')).toBeTruthy();
  });

  it('결과를 누르면 다음 사람으로 넘어가고 남은 수가 준다', () => {
    const [, second] = names();
    unlock();
    press('확인했어요');

    expect(within(card()).getByRole('heading').textContent).toBe(second);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('전화할 사람 5명');
    expect(screen.getByText('1명 끝')).toBeTruthy();
  });

  it('빠르게 두 번 눌러도 다음 환자에게 기록되지 않는다', () => {
    unlock();
    press('확인했어요');
    press('확인했어요'); // 같은 자리에 다음 환자의 같은 버튼이 올라와 있다
    expect(uiLogs()).toHaveLength(1);

    unlock();
    press('확인했어요');
    expect(uiLogs()).toHaveLength(2);
  });

  it('빠르게 눌러도 간격 확인을 읽지 않고 기록할 수 없다', () => {
    unlock();
    press('또 먹었대요');
    press('기록');
    expect(uiLogs()).toHaveLength(0);

    unlock();
    press('기록');
    expect(uiLogs()).toHaveLength(1);
  });

  it('또 먹었다고 확인하고 기록하면 시계가 멈춰 있어도 매번 남고, 통화 확인이 남아 그대로 보인다', () => {
    const [first] = names();
    for (const count of [1, 2]) {
      unlock();
      press('또 먹었대요');
      unlock();
      press('기록');
      expect(uiLogs()).toHaveLength(count);
    }
    expect(within(card()).getByRole('heading').textContent).toBe(first);
  });

  it('전화를 안 받으면 다음 사람으로 넘어가고, 안 받은 사람은 따로 모인다', () => {
    const [first, second] = names();
    unlock();
    press('안 받아요');

    expect(within(card()).getByRole('heading').textContent).toBe(second);
    const missed = screen.getByText('안 받은 사람').closest('section')!;
    expect(within(missed).getByText(first)).toBeTruthy();
    expect(screen.getByText('1명 안 받음')).toBeTruthy();
  });

  it('취소하면 그 사람이 다시 맨 앞으로 온다', async () => {
    const [first] = names();
    unlock();
    press('확인했어요');
    await act(() => vi.advanceTimersByTimeAsync(1_000));

    expect(screen.getByText(`${first} 님 결과를 기록했어요`)).toBeTruthy();
    fireEvent.click(within(screen.getByRole('status')).getByText('취소'));
    expect(within(card()).getByRole('heading').textContent).toBe(first);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('전화할 사람 6명');
  });

  it('저장에 실패하면 알리고 그 사람을 다시 보여 준다', async () => {
    const [first] = names();
    useDoseStore.setState({ failNext: true });
    unlock();
    press('확인했어요');
    await act(() => vi.advanceTimersByTimeAsync(1_000));

    expect(screen.getByRole('alert').textContent).toContain('저장에 실패했어요');
    expect(within(card()).getByRole('heading').textContent).toBe(first);
  });

  it('다음 순서의 이름을 누르면 그 사람을 먼저 연다', () => {
    const third = names()[2];
    unlock();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(third) }));
    expect(within(card()).getByRole('heading').textContent).toBe(third);
  });

  it('모두 끝내면 끝났다고 말하고 누구를 어떻게 확인했는지 보여 준다', () => {
    const called = names();
    for (let i = 0; i < 20 && screen.queryByRole('article'); i++) {
      unlock();
      const done = within(card()).queryByText('확인했어요') ?? within(card()).getByText('전화받고 먹었어요');
      fireEvent.click(done);
    }
    expect(screen.getByRole('heading', { name: '지금 걸 전화를 모두 끝냈어요' })).toBeTruthy();
    expect(screen.getByText('6명 끝')).toBeTruthy();

    const results = within(screen.getByRole('list', { name: '오늘 통화 결과' })).getAllByRole('listitem').map((li) => li.textContent);
    expect(results).toHaveLength(6);
    for (const name of called) expect(results.some((r) => r?.startsWith(name))).toBe(true);
    expect(results.filter((r) => r?.endsWith('통화로 확인'))).toHaveLength(2);
    expect(results.filter((r) => r?.endsWith('전화받고 먹음'))).toHaveLength(4);
  });

  it('한 번씩 다 걸었는데 안 받은 사람이 남았으면 다시 걸라고 말한다', () => {
    for (let i = 0; i < 20 && screen.queryByRole('article'); i++) {
      unlock();
      press('안 받아요');
    }
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('다시 전화할 사람 6명');
    expect(screen.getByRole('heading', { name: '한 번씩 다 걸었어요' })).toBeTruthy();
  });
});
