<a name="0.7.0"></a>
# 0.7.0 (2026-12-17)

### queue
| Commit       | Type  | Description                                                                                                                                                                                                                                  |
| ------------ | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [fa6ee708fd] | feat! | drop a `queue()` query from the batch when its subscriber unsubscribes before the batch is sent: the query never reaches the device, `saveConfiguration` commands included; once the batch is sent, unsubscribing only discards the response |
| [fa6ee708fd] | feat  | pass a new `BatchSnapshot` to the scheduler when a pending query is removed; removing the last one closes the batching window and returns the queue to `READY`                                                                               |
| [fa6ee708fd] | fix   | do not re-send a preempted in-flight query whose subscriber left                                                                                                                                                                             |

[fa6ee708fd]: https://github.com/Eralde/rci-tools/commit/fa6ee708fd55a55e6ee27a394ce2fb05365653f7

<!-- CHANGELOG SPLIT MARKER -->

<a name="0.6.1"></a>
# 0.6.1 (2026-11-20)

### transport
| Commit       | Type | Description                                                                                                                                     |
| ------------ | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| [05469b0267] | fix  | keep `WWW-Authenticate` values that Firefox joins with a bare `\n` in `XHRTransport`, so login no longer falls back from NDW4 to NDW2 and fails |

[05469b0267]: https://github.com/Eralde/rci-tools/commit/05469b0267bb625cd1a96a271be04cdd4ed8088a

<!-- CHANGELOG SPLIT MARKER -->

<a name="0.6.0"></a>
# 0.6.0 (2026-10-26)

### background-process
| Commit       | Type | Description                                                                                                                                                                 |
| ------------ | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [f621ae0c0b] | feat | make the background process lifecycle deterministic: a queued process that has not reached the device finishes locally, `done$` completes on every terminal outcome ([#17]) |
| [62f229bc79] | feat | add `RciBackgroundProcess.error`: the transport error of a process finished with `ERROR` ([#18])                                                                            |
| [62f229bc79] | fix  | keep falsy `data` of a background process ([#18])                                                                                                                           |
| [c942069923] | fix  | emit the final payload to `data$` once                                                                                                                                      |

### lib
| Commit       | Type      | Description                                                                                                                                                                                                                                                                             |
| ------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [f621ae0c0b] | refactor! | export only the public API from the entry point: drop internal symbols (`RciPayloadHelper`, `RciBackgroundTaskQueue`, `Ndw2AuthProtocol`, `Ndw4AuthProtocol`, `NDW4_*`, `QueueTask`, `QUERY_SORT`, `ObjectOrArray`, queue and timeout constants, crypto and login-result utils) ([#17]) |
| [2537e42de1] | fix       | ship ESM type declarations (`index.d.mts`) for `import`, fix "Masquerading as CJS"                                                                                                                                                                                                      |

### queue
| Commit       | Type | Description                                                                                                                                    |
| ------------ | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| [62f229bc79] | fix! | with `saveConfiguration`, an array of N queries emits N results: the save response is dropped, add the save query explicitly to get it ([#18]) |

### rci-manager
| Commit       | Type  | Description                                                                                                                                                                                                                                    |
| ------------ | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [9dd9c8bba7] | feat  | add typed queries: `TypedRciQuery<T>`, `RciResponseOf`, `RciResultsOf`; `queue()` and `execute()` infer the result type ([#19])                                                                                                                |
| [f621ae0c0b] | feat  | add `RciManagerDestroyedError`: calls on a destroyed `RciManager` error with it ([#17])                                                                                                                                                        |
| [234c3a7617] | feat  | add the `requestTimeout` option to `RciManagerOptions` and `RciQueueOptions`: 60000 ms by default, `0` disables it                                                                                                                             |
| [234c3a7617] | feat! | validate timing options: `batchTimeout`, `requestTimeout`, `pollInterval` and background `timeout` outside 0..2147483647 (`pollInterval` > 0) throw `RangeError`; a negative `batchTimeout` and a `pollInterval` below 1 are no longer clamped |

### session-manager
| Commit       | Type | Description                                                                                     |
| ------------ | ---- | ----------------------------------------------------------------------------------------------- |
| [fbf322991d] | fix  | report `unavailable` at once when NDW2 `POST /auth` has no response, skip the final `GET /auth` |
| [e5341b7f2c] | fix  | add the HTTP status to the NDW4 "missing X-NDM-Data header" error                               |

### transport
| Commit       | Type      | Description                                                                                                                                                                                                                                               |
| ------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [f621ae0c0b] | feat      | abort the HTTP request in `FetchTransport` and `XHRTransport` when its subscriber unsubscribes ([#17])                                                                                                                                                    |
| [57dc333a10] | refactor! | make the `HttpTransport` contract stricter: remove `sendQueryArray`, `getHeader()` and `getRealmHeader()` can return `null`, transport errors are `RciHttpError`, fetch and XHR transports accept any 2xx, `is401Error()` takes an `RciHttpError` ([#20]) |

[f621ae0c0b]: https://github.com/Eralde/rci-tools/commit/f621ae0c0baed779e627157aa57ea26b2917fd76
[#17]: https://github.com/Eralde/rci-tools/pull/17
[62f229bc79]: https://github.com/Eralde/rci-tools/commit/62f229bc793ca9686bbc31fe19b602803a491651
[#18]: https://github.com/Eralde/rci-tools/pull/18
[c942069923]: https://github.com/Eralde/rci-tools/commit/c94206992361d153989472577ae999c11bbd4c34
[2537e42de1]: https://github.com/Eralde/rci-tools/commit/2537e42de10bf87e944cd383e693a460825b9bb6
[9dd9c8bba7]: https://github.com/Eralde/rci-tools/commit/9dd9c8bba75d4b5cdf999bf12e045bea1e9ddbab
[#19]: https://github.com/Eralde/rci-tools/pull/19
[234c3a7617]: https://github.com/Eralde/rci-tools/commit/234c3a76179787957ef3afb8f7fb59b6de0e4006
[fbf322991d]: https://github.com/Eralde/rci-tools/commit/fbf322991da949afec68bf1fe692d520ff5dd54e
[e5341b7f2c]: https://github.com/Eralde/rci-tools/commit/e5341b7f2c7c46b659a27088ceb237f3f61b7346
[57dc333a10]: https://github.com/Eralde/rci-tools/commit/57dc333a1093da27f018d31cb1d6de0b42fcbb14
[#20]: https://github.com/Eralde/rci-tools/pull/20

<!-- CHANGELOG SPLIT MARKER -->

<a name="0.5.0"></a>
# 0.5.0 (2026-10-10)

### session-manager
| Commit       | Type | Description                                                                                         |
| ------------ | ---- | --------------------------------------------------------------------------------------------------- |
| [4f5cbb38c2] | feat | add `SessionManager.loginDetailed()`: reports the failure reason and the auth protocol used ([#16]) |

[4f5cbb38c2]: https://github.com/Eralde/rci-tools/commit/4f5cbb38c2c5608ab9152b8925f48ecea5245d38
[#16]: https://github.com/Eralde/rci-tools/pull/16

<!-- CHANGELOG SPLIT MARKER -->

<a name="0.4.3"></a>
# 0.4.3 (2026-08-09)

### transport
| Commit       | Type | Description                                                              |
| ------------ | ---- | ------------------------------------------------------------------------ |
| [56640f0886] | feat | add `XHRTransport`, an `HttpTransport` based on `XMLHttpRequest` ([#15]) |

[56640f0886]: https://github.com/Eralde/rci-tools/commit/56640f0886e38a2e99f98be359c77fd922d3a88c
[#15]: https://github.com/Eralde/rci-tools/pull/15

<!-- CHANGELOG SPLIT MARKER -->

<a name="0.4.2"></a>
# 0.4.2 (2026-08-04)

### background-process
| Commit       | Type | Description                                        |
| ------------ | ---- | -------------------------------------------------- |
| [a8372acb0a] | feat | send a `DELETE` request to the device on `abort()` |

### session-manager
| Commit       | Type | Description                                                        |
| ------------ | ---- | ------------------------------------------------------------------ |
| [85eb264d7d] | fix  | share one login attempt between concurrent `login()` calls ([#14]) |

### transport
| Commit       | Type | Description                                                                            |
| ------------ | ---- | -------------------------------------------------------------------------------------- |
| [85eb264d7d] | fix  | suppress `authError$` on 401 responses during login, add `AuthErrorSuspension` ([#14]) |

[a8372acb0a]: https://github.com/Eralde/rci-tools/commit/a8372acb0a02df5d815f1fecd584c869bda7efe1
[85eb264d7d]: https://github.com/Eralde/rci-tools/commit/85eb264d7d7c5e177813f858db23cff117712fad
[#14]: https://github.com/Eralde/rci-tools/pull/14

<!-- CHANGELOG SPLIT MARKER -->

<a name="0.4.1"></a>
# 0.4.1 (2026-07-30)

### rci-manager
| Commit       | Type | Description                                                                  |
| ------------ | ---- | ---------------------------------------------------------------------------- |
| [535fb60917] | feat | accept a single object or an array of objects in `RciResponseHelper` methods |

[535fb60917]: https://github.com/Eralde/rci-tools/commit/535fb60917b7940eb882164a6de353f2bd7e19f2

<!-- CHANGELOG SPLIT MARKER -->

<a name="0.4.0"></a>
# 0.4.0 (2026-07-28)

### lib
| Commit       | Type      | Description                                                                                                                                                                                 |
| ------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [18bebd7b17] | refactor! | use more convenient types in the public API: generic result type of `execute()` and `queue()`, add `QueryData` and `TaskResult`, rename `Task` to `QueueTask`, remove `RciResponse` ([#12]) |

### queue
| Commit       | Type | Description                                                                                                                                                      |
| ------------ | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [6c09732b0b] | feat | rework blocking of the default queue by the priority queue, add `RciQueue.isBusy`; adding a query to a destroyed queue errors with `QueueDestroyedError` ([#11]) |

### session-manager
| Commit       | Type | Description                                            |
| ------------ | ---- | ------------------------------------------------------ |
| [e0cb36d83a] | feat | support the `x-ndw4-interactive` auth protocol ([#13]) |

[18bebd7b17]: https://github.com/Eralde/rci-tools/commit/18bebd7b171f6fdc5ebefb904beb8ced367141f5
[#12]: https://github.com/Eralde/rci-tools/pull/12
[6c09732b0b]: https://github.com/Eralde/rci-tools/commit/6c09732b0bb6747768db595111b72eb03845c83e
[#11]: https://github.com/Eralde/rci-tools/pull/11
[e0cb36d83a]: https://github.com/Eralde/rci-tools/commit/e0cb36d83a504238a6be1e7b1fa905bf9e01bf13
[#13]: https://github.com/Eralde/rci-tools/pull/13

<!-- CHANGELOG SPLIT MARKER -->

<a name="0.3.2"></a>
# 0.3.2 (2026-07-17)

### rci-manager
| Commit       | Type | Description                                  |
| ------------ | ---- | -------------------------------------------- |
| [87a7b5b90c] | fix  | allow an array of objects in `RciQuery.data` |

[87a7b5b90c]: https://github.com/Eralde/rci-tools/commit/87a7b5b90c97d27d69287eb7cad110011d0b62a1

<!-- CHANGELOG SPLIT MARKER -->

<a name="0.3.1"></a>
# 0.3.1 (2026-07-07)

### rci-manager
| Commit       | Type | Description                                                               |
| ------------ | ---- | ------------------------------------------------------------------------- |
| [be1d4d8feb] | feat | add a `queue()` overload that takes a single query or an array of queries |

[be1d4d8feb]: https://github.com/Eralde/rci-tools/commit/be1d4d8feb484a902563387aea37f5275750e789

<!-- CHANGELOG SPLIT MARKER -->

<a name="0.3.0"></a>
# 0.3.0 (2026-07-07)

### background-process
| Commit       | Type | Description                                                                                                                                   |
| ------------ | ---- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| [153a660096] | feat | add `RciBackgroundProcess.attachToRunning()`, add `ERROR` to `RCI_BACKGROUND_PROCESS_STATE` and `RCI_BACKGROUND_PROCESS_FINISH_REASON` ([#8]) |

### queue
| Commit       | Type | Description                                                                                                                                                                          |
| ------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [70fa43581d] | feat | add batch schedulers (`TimerScheduler`, `RuleScheduler`, `raceSchedulers`), `RciManager.replaceBatchScheduler()`, query stats (`stats$`, `toggleStats()`), export `RciQueue` ([#10]) |
| [e7d8c82f16] | feat | add `RciQueue.destroy()`                                                                                                                                                             |
| [42bafe93a0] | fix  | sort queries in a batch: `show` queries first, `system.configuration.save` last                                                                                                      |

### rci-manager
| Commit       | Type  | Description                                                         |
| ------------ | ----- | ------------------------------------------------------------------- |
| [6ea981eea6] | feat  | add `RciResponseHelper` to extract errors from RCI responses ([#9]) |
| [6ea981eea6] | feat! | `RciQuery.extractData` defaults to `true` ([#9])                    |

### transport
| Commit       | Type | Description                                                      |
| ------------ | ---- | ---------------------------------------------------------------- |
| [57ce0c8d41] | fix  | emit `authError$` once on a 401 response, add `AuthErrorHandler` |

[153a660096]: https://github.com/Eralde/rci-tools/commit/153a660096601a37b90074a8978c6c61d9ff3e01
[#8]: https://github.com/Eralde/rci-tools/pull/8
[70fa43581d]: https://github.com/Eralde/rci-tools/commit/70fa43581dffde2a0c6afa7bae4d1b534397e74e
[#10]: https://github.com/Eralde/rci-tools/pull/10
[e7d8c82f16]: https://github.com/Eralde/rci-tools/commit/e7d8c82f16ca1f647aad185e90dc69975f39eb42
[42bafe93a0]: https://github.com/Eralde/rci-tools/commit/42bafe93a0fea922849b690e7329412f099d2d80
[6ea981eea6]: https://github.com/Eralde/rci-tools/commit/6ea981eea62da9e602434a4fc92a25cc0e63da30
[#9]: https://github.com/Eralde/rci-tools/pull/9
[57ce0c8d41]: https://github.com/Eralde/rci-tools/commit/57ce0c8d41d0921f1311b757f4628f31ac980094

<!-- CHANGELOG SPLIT MARKER -->

<a name="0.2.0"></a>
# 0.2.0 (2026-02-01)

### background-process
| Commit       | Type  | Description                                                                                                                                         |
| ------------ | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| [cc2d227371] | feat! | rework the background process API: `RciBackgroundProcess` with `state$`, `start()`, `abort()` and `setQueued()` replaces `RciBackgroundTask` ([#7]) |

### rci-manager
| Commit       | Type      | Description                                               |
| ------------ | --------- | --------------------------------------------------------- |
| [cc2d227371] | refactor! | `execute()` and `queue()` return `Observable<any>` ([#7]) |

[cc2d227371]: https://github.com/Eralde/rci-tools/commit/cc2d2273714df853ea7b68e6a8c9b4acdf3fc3c6
[#7]: https://github.com/Eralde/rci-tools/pull/7
