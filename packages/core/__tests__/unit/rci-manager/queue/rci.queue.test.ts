import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {NEVER, Subject, firstValueFrom, of, throwError} from 'rxjs';
import {map, take, toArray} from 'rxjs/operators';
import {
  type BaseHttpResponse,
  type BatchScheduler,
  type BatchSnapshot,
  type GenericObject,
  QueueNotIdleError,
  RCI_QUEUE_STATE,
  RciHttpError,
  RciQueue,
  type RciQueueState,
  TimerScheduler,
} from '../../../../src';
import {makeTransport, respondToQueryArray} from '../../test.utils';

const FAKE_RCI = 'http://device/rci/';

describe('RciQueue', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('isBusy$', () => {
    it('emits true when state transitions to BATCHING_TASKS', async () => {
      const transport = makeTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100});

      const emissions$ = queue.isBusy$.pipe(take(2), toArray());
      const promise = firstValueFrom(emissions$);

      queue.addTask({path: 'show.version'}).subscribe();
      vi.advanceTimersByTime(0);

      await expect(promise).resolves.toEqual([false, true]);
    });

    it('emits false when state returns to READY', async () => {
      const transport = makeTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 0});

      const emissions$ = queue.isBusy$.pipe(take(4), toArray());
      const promise = firstValueFrom(emissions$);

      queue.addTask({path: 'show.version'}).subscribe();
      vi.advanceTimersByTime(0);

      await expect(promise).resolves.toEqual([false, true, true, false]);
    });
  });

  describe('destroy()', () => {
    it('should be a method on RciQueue', () => {
      const transport = makeTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 0});

      expect(typeof queue.destroy).toBe('function');
      expect(() => queue.destroy()).not.toThrow();
    });

    it('completes state$ and prevents further emissions', async () => {
      const transport = makeTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100});

      const completed = vi.fn();

      queue.state$.subscribe({complete: completed});

      queue.destroy();
      expect(completed).toHaveBeenCalledTimes(1);
    });

    it('is idempotent - double destroy does not throw', () => {
      const transport = makeTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 0});

      queue.destroy();
      expect(() => queue.destroy()).not.toThrow();
    });
  });

  describe('BatchSnapshot emissions', () => {
    it('emits stable createdAt, increasing elapsedMs, taskCount, queryCount, and queryPaths', () => {
      const transport = makeTransport();
      const snapshots: BatchSnapshot[] = [];
      const scheduler: BatchScheduler = {
        schedule: (batch$) => {
          batch$.subscribe((snapshot) => {
            snapshots.push(snapshot);
          });
          return NEVER;
        },
      };
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100, scheduler});

      vi.setSystemTime(1_000);
      queue.addTask({path: 'show.version'}).subscribe();
      vi.setSystemTime(1_010);
      queue.addTask({path: 'show.system'}).subscribe();

      expect(snapshots).toHaveLength(2);
      expect(snapshots[0]?.createdAt).toBe(1_000);
      expect(snapshots[1]?.createdAt).toBe(1_000);
      expect(snapshots[0]?.elapsedMs).toBe(0);
      expect(snapshots[1]?.elapsedMs).toBe(10);
      expect(snapshots[0]?.taskCount).toBe(1);
      expect(snapshots[1]?.taskCount).toBe(2);
      expect(snapshots[0]?.queryCount).toBe(1);
      expect(snapshots[1]?.queryCount).toBe(2);
      expect(snapshots[0]?.queryPaths).toEqual(['show.version']);
      expect(snapshots[1]?.queryPaths).toEqual(['show.version', 'show.system']);
      expect(snapshots[0]?.queryPaths).not.toBe(snapshots[1]?.queryPaths);
    });

    it('preserves queryPath order and duplicates across tasks', () => {
      const transport = makeTransport();
      const snapshots: BatchSnapshot[] = [];
      const scheduler: BatchScheduler = {
        schedule: (batch$) => {
          batch$.subscribe((snapshot) => {
            snapshots.push(snapshot);
          });
          return NEVER;
        },
      };
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100, scheduler});

      vi.setSystemTime(2_000);
      queue.addTask([{path: 'show.version'}, {path: 'show.system'}]).subscribe();
      vi.setSystemTime(2_005);
      queue.addTask({path: 'show.version'}).subscribe();

      expect(snapshots).toHaveLength(2);
      expect(snapshots[0]?.queryPaths).toEqual(['show.version', 'show.system']);
      expect(snapshots[1]?.queryPaths).toEqual(['show.version', 'show.system', 'show.version']);
      expect(snapshots[1]?.taskCount).toBe(2);
      expect(snapshots[1]?.queryCount).toBe(3);
    });

    it('queryCount counts flattened queries from multi-query tasks', () => {
      const transport = makeTransport();
      const snapshots: BatchSnapshot[] = [];
      const scheduler: BatchScheduler = {
        schedule: (batch$) => {
          batch$.subscribe((snapshot) => {
            snapshots.push(snapshot);
          });
          return NEVER;
        },
      };
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100, scheduler});

      vi.setSystemTime(3_000);
      queue.addTask([{path: 'a'}, {path: 'b'}, {path: 'c'}]).subscribe();

      expect(snapshots).toHaveLength(1);
      expect(snapshots[0]?.taskCount).toBe(1);
      expect(snapshots[0]?.queryCount).toBe(3);
      expect(snapshots[0]?.queryPaths).toEqual(['a', 'b', 'c']);
    });

    it('taskCount increments per addTask call', () => {
      const transport = makeTransport();
      const snapshots: BatchSnapshot[] = [];
      const scheduler: BatchScheduler = {
        schedule: (batch$) => {
          batch$.subscribe((snapshot) => {
            snapshots.push(snapshot);
          });
          return NEVER;
        },
      };
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100, scheduler});

      vi.setSystemTime(4_000);
      queue.addTask({path: 'first'}).subscribe();
      queue.addTask({path: 'second'}).subscribe();
      queue.addTask({path: 'third'}).subscribe();

      expect(snapshots).toHaveLength(3);
      expect(snapshots.map((s) => s.taskCount)).toEqual([1, 2, 3]);
    });
  });

  describe('setScheduler()', () => {
    it('throws QueueNotIdleError when queue is not READY', () => {
      const transport = makeTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100});

      queue.addTask({path: 'show.version'}).subscribe();

      expect(() => {
        queue.setScheduler(new TimerScheduler(1));
      }).toThrowError(QueueNotIdleError);
    });

    it('replaces scheduler in READY state', () => {
      const transport = makeTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100});

      expect(() => {
        queue.setScheduler(new TimerScheduler(1));
      }).not.toThrow();
    });

    it('uses replaced scheduler and ignores the old one', () => {
      const transport = makeTransport();
      const oldFlush$ = new Subject<void>();
      const queue = new RciQueue(
        FAKE_RCI,
        transport,
        {
          batchTimeout: 0,
          scheduler: {schedule: () => oldFlush$.asObservable()},
        },
      );

      queue.addTask({path: 'first'}).subscribe();
      oldFlush$.next();
      expect(transport.post).toHaveBeenCalledTimes(1);

      const newFlush$ = new Subject<void>();

      queue.setScheduler({schedule: () => newFlush$.asObservable()});
      queue.addTask({path: 'second'}).subscribe();

      oldFlush$.next(); // old scheduler firing must do nothing
      expect(transport.post).toHaveBeenCalledTimes(1);

      newFlush$.next();
      expect(transport.post).toHaveBeenCalledTimes(2);
    });
  });

  describe('addTask subscription behavior', () => {
    it('does not enqueue a blocked task until returned observable is subscribed', () => {
      const transport = makeTransport();
      const blockerQueue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100});
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100, blockerQueue});
      const states: string[] = [];

      queue.state$.subscribe((state) => states.push(state));

      queue.addTask({path: 'show.version'});

      expect(states).toEqual(['READY']);
      expect(transport.post).not.toHaveBeenCalled();
    });

    it('does not mutate caller query array when saveConfiguration is true', () => {
      const transport = makeTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 0});
      const queries = [{path: 'show.version'}];

      queue.addTask(queries, true).subscribe();
      vi.advanceTimersByTime(0);

      expect(queries).toEqual([{path: 'show.version'}]);
      expect(transport.post).toHaveBeenCalledWith(FAKE_RCI, [
        {show: {version: {}}},
        {system: {configuration: {save: {}}}},
      ]);
    });

    it('unsubscribe mid-batch does not corrupt subsequent batches', () => {
      vi.useFakeTimers();

      const transport = makeTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100});

      const sub1 = queue.addTask({path: 'show.version'}).subscribe();

      sub1.unsubscribe();

      // Another task should still flush correctly
      queue.addTask({path: 'show.system'}).subscribe();
      vi.advanceTimersByTime(100);

      expect(transport.post).toHaveBeenCalledTimes(1);

      vi.useRealTimers();
    });
  });

  describe('unsubscribe behavior', () => {
    it('removes a not-yet-sent task when its subscriber unsubscribes', () => {
      const transport = makeTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100});

      const subscription = queue.addTask({path: 'show.version'}).subscribe();

      subscription.unsubscribe();

      vi.advanceTimersByTime(100);

      expect(transport.post).not.toHaveBeenCalled();
    });

    it('keeps the rest of a pending batch when one subscriber unsubscribes', () => {
      const transport = makeTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100});
      const results: unknown[] = [];

      const removed = queue.addTask({path: 'show.version'}).subscribe();

      queue.addTask({path: 'show.system'}).subscribe((result) => results.push(result));
      removed.unsubscribe();

      vi.advanceTimersByTime(100);

      expect(transport.post).toHaveBeenCalledTimes(1);
      expect(transport.post).toHaveBeenCalledWith(FAKE_RCI, [{show: {system: {}}}]);
      expect(results).toEqual([undefined]);
    });

    it('leaves an in-flight task alone when its subscriber unsubscribes', () => {
      const transport = makeTransport();
      const response$ = new Subject<BaseHttpResponse>();

      vi.mocked(transport.post).mockReturnValue(response$);

      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 0});

      const subscription = queue.addTask({path: 'show.version'}).subscribe();

      vi.advanceTimersByTime(0);
      expect(transport.post).toHaveBeenCalledTimes(1);

      subscription.unsubscribe();

      response$.next({status: 200, data: [{show: {version: {release: '1'}}}]});
      response$.complete();

      // the queue settles and stays usable after the abandoned response
      queue.addTask({path: 'show.system'}).subscribe();
      vi.advanceTimersByTime(0);

      expect(transport.post).toHaveBeenCalledTimes(2);
      expect(transport.post).toHaveBeenLastCalledWith(FAKE_RCI, [{show: {system: {}}}]);
    });

    it('still delivers to the remaining subscriber of an identical queued query', () => {
      const transport = makeTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 0});
      const results: unknown[] = [];

      respondToQueryArray(transport, (queryArray) => of(queryArray));

      const removed = queue.addTask({path: 'show.version'}).subscribe();

      queue.addTask({path: 'show.version'}).subscribe((result) => results.push(result));
      removed.unsubscribe();

      vi.advanceTimersByTime(0);

      expect(transport.post).toHaveBeenCalledTimes(1);
      expect(transport.post).toHaveBeenCalledWith(FAKE_RCI, [{show: {version: {}}}]);
      expect(results).toEqual([{}]);
    });

    it('emits an updated batch snapshot when a pending task is removed', () => {
      const transport = makeTransport();
      const snapshots: BatchSnapshot[] = [];
      const scheduler: BatchScheduler = {
        schedule: (batch$) => {
          batch$.subscribe((snapshot) => {
            snapshots.push(snapshot);
          });
          return NEVER;
        },
      };
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100, scheduler});

      const removed = queue.addTask({path: 'show.version'}).subscribe();

      queue.addTask({path: 'show.system'}).subscribe();
      removed.unsubscribe();

      expect(snapshots[snapshots.length - 1]?.taskCount).toBe(1);
      expect(snapshots[snapshots.length - 1]?.queryPaths).toEqual(['show.system']);
    });

    it('closes the batching window when the last pending task is removed', () => {
      const transport = makeTransport();
      const snapshots: BatchSnapshot[] = [];
      // a count-based scheduler that never fires for a single task
      const scheduler: BatchScheduler = {
        schedule: (batch$) => {
          batch$.subscribe((snapshot) => {
            snapshots.push(snapshot);
          });
          return NEVER;
        },
      };
      const queue = new RciQueue(FAKE_RCI, transport, {scheduler});
      const states: RciQueueState[] = [];

      queue.state$.subscribe((state) => states.push(state));

      const subscription = queue.addTask({path: 'show.version'}).subscribe();

      expect(states[states.length - 1]).toBe(RCI_QUEUE_STATE.BATCHING_TASKS);

      subscription.unsubscribe();

      expect(states[states.length - 1]).toBe(RCI_QUEUE_STATE.READY);
      expect(queue.isBusy).toBe(false);
      expect(snapshots.every((snapshot) => snapshot.taskCount > 0)).toBe(true);

      // the queue opens a new window for the next task
      queue.addTask({path: 'show.system'}).subscribe();

      expect(states[states.length - 1]).toBe(RCI_QUEUE_STATE.BATCHING_TASKS);
      expect(snapshots[snapshots.length - 1]?.queryPaths).toEqual(['show.system']);
    });
  });

  describe('QueueNotIdleError', () => {
    it('exposes the current state when thrown', () => {
      const transport = makeTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100});

      queue.addTask({path: 'show.version'}).subscribe();

      try {
        queue.setScheduler(new TimerScheduler(1));
        throw new Error('Expected QueueNotIdleError');
      } catch (error) {
        expect(error).toBeInstanceOf(QueueNotIdleError);
        expect((error as QueueNotIdleError).state).toBe('BATCHING_TASKS');
      }
    });
  });

  describe('scheduler error handling', () => {
    it('delivers a malformed batch reply to queue subscribers as RciHttpError', () => {
      const transport = makeTransport();

      vi.mocked(transport.post).mockReturnValue(of({status: 200, data: {}}));

      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 0});
      const error = vi.fn();

      queue.addTask({path: 'show.version'}).subscribe({error});
      vi.advanceTimersByTime(0);

      expect(error).toHaveBeenCalledTimes(1);
      expect(error.mock.calls[0]![0]).toBeInstanceOf(RciHttpError);
      expect(error.mock.calls[0]![0].status).toBe(200);
      expect(error.mock.calls[0]![0].response.data).toEqual({});
    });

    it('errors tasks instead of losing them when the transport throws synchronously', () => {
      const transport = {
        ...makeTransport(),
        post: vi.fn().mockImplementation(() => {
          throw new Error('sync transport failure');
        }),
      };
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 0});
      const error = vi.fn();

      queue.addTask({path: 'show.version'}).subscribe({error});

      vi.advanceTimersByTime(0);

      expect(error).toHaveBeenCalledTimes(1);
    });

    it('flushes batch when scheduler throws', () => {
      const transport = makeTransport();
      const faultyScheduler: BatchScheduler = {
        schedule: () => throwError(() => new Error('boom')),
      };
      const queue = new RciQueue(FAKE_RCI, transport, {scheduler: faultyScheduler});

      queue.addTask({path: 'show.version'}).subscribe();

      expect(transport.post).toHaveBeenCalledTimes(1);
    });
  });

  describe('saveConfiguration results', () => {
    const makeEchoTransport = () => {
      const transport = makeTransport();

      respondToQueryArray(transport, queryArray => of(queryArray));

      return transport;
    };

    const DESCRIPTION = {path: 'system.description', data: 'Home'};
    const NAME = {path: 'system.name', data: 'router'};
    const SAVE = {path: 'system.configuration.save'};

    it('emits one result per input query for an array task', () => {
      const queue = new RciQueue(FAKE_RCI, makeEchoTransport(), {batchTimeout: 0});
      const results: unknown[] = [];

      queue.addTask([DESCRIPTION, NAME], true).subscribe((result) => results.push(result));
      vi.advanceTimersByTime(0);

      expect(results).toEqual([['Home', 'router']]);
    });

    it('emits the query result only for a single task', () => {
      const queue = new RciQueue(FAKE_RCI, makeEchoTransport(), {batchTimeout: 0});
      const results: unknown[] = [];

      queue.addTask(DESCRIPTION, true).subscribe((result) => results.push(result));
      vi.advanceTimersByTime(0);

      expect(results).toEqual(['Home']);
    });

    it('returns the result of an explicit save query', () => {
      const queue = new RciQueue(FAKE_RCI, makeEchoTransport(), {batchTimeout: 0});
      const results: unknown[] = [];

      queue.addTask([DESCRIPTION, SAVE]).subscribe((result) => results.push(result));
      vi.advanceTimersByTime(0);

      expect(results).toEqual([['Home', {}]]);
    });

    it('sends one save query for an explicit and a synthetic save in one batch', () => {
      const transport = makeEchoTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 100});
      const results: unknown[] = [];

      queue.addTask([DESCRIPTION, SAVE]).subscribe((result) => results.push(result));
      queue.addTask(NAME, true).subscribe((result) => results.push(result));
      vi.advanceTimersByTime(100);

      const [, payload] = vi.mocked(transport.post).mock.calls[0]!;

      expect(JSON.stringify(payload).match(/"save"/g)).toHaveLength(1);
      expect(results).toEqual([['Home', {}], 'router']);
    });

    it('keeps duplicate queries and drops the save result', () => {
      const queue = new RciQueue(FAKE_RCI, makeEchoTransport(), {batchTimeout: 0});
      const results: unknown[] = [];

      queue.addTask([DESCRIPTION, DESCRIPTION], true).subscribe((result) => results.push(result));
      vi.advanceTimersByTime(0);

      expect(results).toEqual([['Home', 'Home']]);
    });

    it('emits N results when the response is truncated', () => {
      const transport = makeTransport();
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 0});
      const results: unknown[] = [];

      vi.mocked(transport.post).mockReturnValue(of({status: 200, data: []}));

      queue.addTask([DESCRIPTION, NAME], true).subscribe((result) => results.push(result));
      vi.advanceTimersByTime(0);

      expect(results).toEqual([[undefined, undefined]]);
    });

    it('keeps result arity after preemption and re-send', () => {
      const transport = makeEchoTransport();
      const pending$ = new Subject<GenericObject[]>();
      const blockerQueue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 0});
      const queue = new RciQueue(FAKE_RCI, transport, {batchTimeout: 0, blockerQueue});
      const results: unknown[] = [];

      // first send of the batch queue hangs, then the blocker preempts it
      vi.mocked(transport.post)
        .mockImplementation((_url, queryArray) => of({status: 200, data: queryArray}))
        .mockImplementationOnce(() => pending$.pipe(map(data => ({status: 200, data}))));

      queue.addTask([DESCRIPTION, NAME], true).subscribe((result) => results.push(result));
      vi.advanceTimersByTime(0);
      blockerQueue.addTask({path: 'show.version'}).subscribe();
      vi.advanceTimersByTime(0);

      expect(results).toEqual([['Home', 'router']]);
    });
  });
});
