import {
  BehaviorSubject,
  NEVER,
  Observable,
  ReplaySubject,
  Subject,
  Subscription,
  delayWhen,
  filter,
  map,
  of,
  race,
  repeat,
  skipWhile,
  switchMap,
  take,
  tap,
  timer,
} from 'rxjs';
import type {GenericObject, ObjectOrArray} from '../../type.utils';
import type {BaseHttpResponse, HttpTransport} from '../../transport/http.transport';
import type {RciQuery} from '../query/rci.query';
import {resolveDuration} from '../rci.timing';

export interface RciBackgroundProcessOptions {
  pollInterval?: number; // time between polling requests to check for updates
  timeout?: number; // timeout that will abort the background process
}

export const DEFAULT_BACKGROUND_PROCESS_OPTIONS: Required<RciBackgroundProcessOptions> = {
  pollInterval: 1000,
  timeout: 0,
};

export enum RCI_BACKGROUND_PROCESS_FINISH_REASON {
  DONE = 'DONE',
  ABORTED = 'ABORTED',
  TIMED_OUT = 'TIMED_OUT',
  ERROR = 'ERROR',
}

export enum RCI_BACKGROUND_PROCESS_STATE {
  INIT = 'INIT',
  QUEUED = 'QUEUED',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  ABORTING = 'ABORTING',
  ABORTED = 'ABORTED',
  TIMED_OUT = 'TIMED_OUT',
  ERROR = 'ERROR',
}

const FINAL_STATE_BY_REASON: Record<RCI_BACKGROUND_PROCESS_FINISH_REASON, RCI_BACKGROUND_PROCESS_STATE> = {
  [RCI_BACKGROUND_PROCESS_FINISH_REASON.DONE]: RCI_BACKGROUND_PROCESS_STATE.COMPLETED,
  [RCI_BACKGROUND_PROCESS_FINISH_REASON.ABORTED]: RCI_BACKGROUND_PROCESS_STATE.ABORTED,
  [RCI_BACKGROUND_PROCESS_FINISH_REASON.TIMED_OUT]: RCI_BACKGROUND_PROCESS_STATE.TIMED_OUT,
  [RCI_BACKGROUND_PROCESS_FINISH_REASON.ERROR]: RCI_BACKGROUND_PROCESS_STATE.ERROR,
};

export class RciBackgroundProcess<CommandType extends string = string> {
  public readonly data$: Observable<GenericObject | null>;
  public readonly result$: Observable<GenericObject | null>;
  public readonly done$: Observable<RCI_BACKGROUND_PROCESS_FINISH_REASON>;
  public readonly state$: Observable<RCI_BACKGROUND_PROCESS_STATE>;

  public readonly command: CommandType;
  public readonly data: RciQuery['data'];
  public readonly options: RciBackgroundProcessOptions;

  private readonly responseSub$ = new Subject<GenericObject | null>();
  private readonly resultSub$ = new Subject<GenericObject | null>();
  private readonly doneSub$ = new Subject<RCI_BACKGROUND_PROCESS_FINISH_REASON>();
  private readonly abortSub$ = new ReplaySubject<void>(1);

  private readonly subscriptions = new Subscription();
  private isDestroyed = false;
  private lastError: unknown = null;

  private readonly rciPath: string;
  private readonly httpTransport: HttpTransport<BaseHttpResponse>;
  private readonly pollIntervalMs: number;
  private readonly timeoutMs: number;

  private readonly stateSub$ = new BehaviorSubject<RCI_BACKGROUND_PROCESS_STATE>(RCI_BACKGROUND_PROCESS_STATE.INIT);
  private readonly startTrigger$: Subject<void> = new Subject<void>();
  private isAttached = false;

  constructor(
    command: CommandType,
    data: RciQuery['data'],
    options: RciBackgroundProcessOptions,
    rciPath: string,
    httpTransport: HttpTransport<BaseHttpResponse>,
  ) {
    this.command = command;
    this.data = data;
    this.options = {...options};
    this.rciPath = rciPath;
    this.httpTransport = httpTransport;

    this.pollIntervalMs = resolveDuration(
      'pollInterval',
      options.pollInterval,
      {
        fallback: DEFAULT_BACKGROUND_PROCESS_OPTIONS.pollInterval,
        positive: true,
      },
    );

    this.timeoutMs = resolveDuration(
      'timeout',
      options.timeout,
      {
        fallback: DEFAULT_BACKGROUND_PROCESS_OPTIONS.timeout,
      },
    );

    this.data$ = this.responseSub$.asObservable().pipe(filter(Boolean));
    this.result$ = this.resultSub$.asObservable();
    this.done$ = this.doneSub$.asObservable();
    this.state$ = this.stateSub$.asObservable();

    this.subscriptions.add(
      this.startTrigger$
        .pipe(
          filter(() => {
            return this.stateSub$.value === RCI_BACKGROUND_PROCESS_STATE.INIT
              || this.stateSub$.value === RCI_BACKGROUND_PROCESS_STATE.QUEUED;
          }),
          map(() => {
            this.stateSub$.next(RCI_BACKGROUND_PROCESS_STATE.RUNNING);

            return this;
          }),
        )
        .subscribe(() => {
          this.execute();
        }),
    );

    this.subscriptions.add(
      this.done$
        .subscribe((reason: RCI_BACKGROUND_PROCESS_FINISH_REASON) => {
          this.stateSub$.next(FINAL_STATE_BY_REASON[reason]);
        }),
    );
  }

  public getState(): RCI_BACKGROUND_PROCESS_STATE {
    return this.stateSub$.value;
  }

  public get error(): unknown {
    return this.lastError;
  }

  private getProcessUrl(path: string): string {
    return `${this.rciPath}${path.replace(/\./g, '/')}`;
  }

  private requestRemoteStop(): void {
    this.httpTransport.delete(this.getProcessUrl(this.command))
      .subscribe({
        error: (error: unknown) => {
          console.error(`Failed to stop background process: ${this.command}`, error);
        },
      });
  }

  public destroy(): void {
    if (this.isDestroyed) {
      return;
    }

    this.isDestroyed = true;

    this.subscriptions.unsubscribe();
    this.responseSub$.complete();
    this.resultSub$.complete();
    this.doneSub$.complete();
    this.abortSub$.complete();
    this.startTrigger$.complete();
    this.stateSub$.complete();
  }

  public start(): boolean {
    if (this.stateSub$.value !== RCI_BACKGROUND_PROCESS_STATE.INIT) {
      console.error(`Cannot start process: current state is ${this.stateSub$.value}`);

      return false;
    }

    this.startTrigger$.next();

    return true;
  }

  public attachToRunning(): boolean {
    if (this.stateSub$.value !== RCI_BACKGROUND_PROCESS_STATE.INIT) {
      console.error(`Cannot attach to process: current state is ${this.stateSub$.value}`);

      return false;
    }

    this.isAttached = true;

    this.startTrigger$.next();

    return true;
  }

  public abort(): boolean {
    // a queued process has not reached the device yet: finish it locally
    if (this.stateSub$.value === RCI_BACKGROUND_PROCESS_STATE.QUEUED) {
      this.finish(RCI_BACKGROUND_PROCESS_FINISH_REASON.ABORTED);

      return true;
    }

    if (this.stateSub$.value !== RCI_BACKGROUND_PROCESS_STATE.RUNNING) {
      console.error(`Cannot abort process: current state is ${this.stateSub$.value}`);

      return false;
    }

    this.stateSub$.next(RCI_BACKGROUND_PROCESS_STATE.ABORTING);

    this.requestRemoteStop();
    this.abortSub$.next();
    this.abortSub$.complete();

    return true;
  }

  public setQueued(trigger: Observable<unknown>): boolean {
    if (this.stateSub$.value !== RCI_BACKGROUND_PROCESS_STATE.INIT) {
      console.error(`Cannot queue process: current state is ${this.stateSub$.value}`);

      return false;
    }

    this.stateSub$.next(RCI_BACKGROUND_PROCESS_STATE.QUEUED);

    const triggerSub$ = trigger
      .pipe(
        take(1),
      )
      .subscribe(() => {
        this.startTrigger$.next();
      });

    this.subscriptions.add(triggerSub$);

    return true;
  }

  private finish(reason: RCI_BACKGROUND_PROCESS_FINISH_REASON): void {
    this.responseSub$.complete();
    this.resultSub$.complete();
    this.doneSub$.next(reason);
    this.doneSub$.complete();
  }

  protected markDone(): void {
    this.doneSub$.next(RCI_BACKGROUND_PROCESS_FINISH_REASON.DONE);
    this.doneSub$.complete();
  }

  protected execute(): void {
    const timeoutTrigger$ = this.timeoutMs
      ? timer(this.timeoutMs)
      : NEVER;

    const timeout$ = timeoutTrigger$.pipe(
      tap(() => this.requestRemoteStop()),
      map(() => RCI_BACKGROUND_PROCESS_FINISH_REASON.TIMED_OUT),
    );
    const abort$ = this.abortSub$.pipe(map(() => RCI_BACKGROUND_PROCESS_FINISH_REASON.ABORTED));

    const task$ = this.executeTask(
      this.command,
      this.data,
    );

    const race$: Observable<GenericObject | RCI_BACKGROUND_PROCESS_FINISH_REASON> = race(task$, timeout$, abort$);

    const raceSub$ = race$.subscribe({
      next: (result: GenericObject | RCI_BACKGROUND_PROCESS_FINISH_REASON) => {
        if (typeof result === 'string') {
          if (Object.values(RCI_BACKGROUND_PROCESS_FINISH_REASON).includes(result)) {
            this.responseSub$.next(null);
            this.doneSub$.next(result);
            this.doneSub$.complete();
          } else {
            this.markDone();
          }
        } else {
          this.responseSub$.next(result);
          this.resultSub$.next(result);
          this.markDone();
        }

        this.responseSub$.complete();
        this.resultSub$.complete();
      },
      error: (error: unknown) => {
        this.lastError = error;

        this.finish(RCI_BACKGROUND_PROCESS_FINISH_REASON.ERROR);
      },
    });

    this.subscriptions.add(raceSub$);
  }

  protected executeTask(
    path: string,
    data: RciQuery['data'],
  ): Observable<GenericObject> {
    const url = this.getProcessUrl(path);

    const onDataUpdate: (data: GenericObject) => void = (data) => this.responseSub$.next(data);
    const isFinished = (response: BaseHttpResponse) => !((response.data as GenericObject)?.['continued']);
    const getQuery = () => this.httpTransport.get(url);

    const initialRequest$ = this.isAttached
      ? this.httpTransport.get(url)
      : this.httpTransport.post(url, data);

    return initialRequest$
      .pipe(
        switchMap((response) => {
          if (isFinished(response)) {
            return of(response.data as ObjectOrArray);
          }

          const queryPipe$ = of(null)
            .pipe(
              switchMap(() => getQuery()),
              map((getResponse) => {
                if (!isFinished(getResponse)) {
                  onDataUpdate(getResponse.data as GenericObject);
                }

                return getResponse;
              }),
              delayWhen((getResponse) => timer(isFinished(getResponse) ? 0 : this.pollIntervalMs)),
              repeat(),
            );

          onDataUpdate(response.data as GenericObject);

          return queryPipe$
            .pipe(
              skipWhile((getResponse) => !isFinished(getResponse)),
              map((finalResponse) => finalResponse.data as ObjectOrArray),
              take(1),
            );
        }),
      ) as Observable<GenericObject>;
  }
}
