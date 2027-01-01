# Strata Desktop · P40

База / Base [0ad1f3d24](https://github.com/Niko1221/Strata/tree/0ad1f3d24c201765f14a0946cff9b4547b2c0daf). Для веб-клиента / Web host only: `git restore --source=464a7bde8c67caf98a65a971fa8bc9856720941c --staged --worktree -- app/host app/desktop/harness-pin.json app/desktop/scripts app/desktop/strata-harness`. Затем / Then apply [index.json](index.json) in order. The desktop branch already includes all changes.

41 файла · 10 Engine, 5 Control, 26 Desktop. Номера внутри групп постоянны. Порядок применения задаёт [индекс](index.json). / Stable IDs, apply in manifest order.

## Engine

| ID | Назначение / Purpose |
|---|---|
| [01](engine/01-prefill-fusion-threshold.patch) | Swift IQ4_XS · Порог слияния операций префилла в 512 токенов / Prefill fusion threshold, STRATA_PF_FUSION_MIN_T. |
| [02](engine/02-optional-iq-down-int8-prefill.patch) | INT8 для экспертов / INT8 i-quant down projections |
| [03](engine/03-p40-hc-wide.patch) | Широкие загрузки Q8 / Pascal HC wide loads |
| [04](engine/04-hybridspec.patch) | Swift · [HybridSpec #10246](https://github.com/Niko1221/Strata/pull/10246), адаптивное окно DFlash2, MSVC и [справка](https://github.com/7mz4-dev/sm_61-Strata-Special-Kernels/pull/13) / Adaptive draft width, compiler and help fixes. |
| [08](engine/08-portable-diagnostics.patch) | Убирает путь сборки из диагностики CUDA и ссылки на PDB / Omit local build paths from CUDA errors and the Windows PDB reference. |
| [10](engine/10-glimmer-dp4a.patch) | Glimmer · Q4_K DP4A, векторные загрузки и бюджет регистров DFlash2 ×7 / Shared sums, vector loads and register tuning on sm_61, [#12087](https://github.com/Niko1221/Strata/pull/12087). |
| [11](engine/11-vision-avx.patch) | Glimmer · Зрение на CPU, AVX1 4×16, панели по 128 столбцов / CPU vision, 128-column panels, no FMA. |
| [14](engine/14-glimmer-slot-branch.patch) | При смене длинной ветки сохраняет KV в ОЗУ, даже если заголовок общий. Park diverging branches with at least 2,048 replaced tokens and at most 50% overlap. Requires a host slot budget. |
| [15](engine/15-avx1-mxfp4-init.patch) | Вычисление MXFP4 при сборке / Initialize the MXFP4 scale table at compile time to avoid BMI2 SHLX before runtime CPU dispatch on Ivy Bridge. |
| [16](engine/16-dflash-slot-kv.patch) | DFlash2 сохраняет только подтверждённые строки KV вместе с длинным чатом. Save and restore committed draft rows within the same RAM budget. |

## Control

| ID | Назначение / Purpose |
|---|---|
| [01](control/01-split-gguf-cache-budget.patch) | Бюджет ОЗУ / Split GGUF memory accounting |
| [02](control/02-qwen4-loop-drafting.patch) | Loop T2 с MTP или DFlash2 / Explicit drafting with Loop T2 |
| [03](control/03-muse-grid.patch) | Прямоугольные изображения / Match rectangular grids to C++ log aspect ratio, adapted from [#12542](https://github.com/Niko1221/Strata/pull/12542). |
| [04](control/04-glimmer-cache-metrics.patch) | Счётчики сохранений и восстановлений Glimmer / Glimmer park and restore counters from [PR #12953](https://github.com/Niko1221/Strata/pull/12953), 57cbbd4fa. |
| [05](control/05-glimmer-cold.patch) | Glimmer · Выполнять явный запрос без кэша / Respect cache_prompt=false, [petzlux #11603](https://github.com/Niko1221/Strata/pull/11603) + regression test. |

## Desktop

| ID | Назначение / Purpose |
|---|---|
| [01](desktop/01-windows-shell.patch) | Оболочка Ivy Bridge / Rust release, native dialogs, tray |
| [02](desktop/02-host.patch) | Автозагрузка, ключи, память, Рой / Host, stable endpoints, FreeLLM, document reuse |
| [03](desktop/03-ui.patch) | Русский интерфейс и настройки / UI, localization and model profiles |
| [04](desktop/04-tests.patch) | Проверки Desktop / Regression tests |
| [05](desktop/05-swarm.patch) | Роли Роя, локальный помощник, резерв при лимите, Ponytail / Chat swarm roles, local helper, quota fallback and Ponytail. |
| [06](desktop/06-rsi.patch) | Локальные уроки RSI и проверка после правок / Workspace lessons and post-edit verification. |
| [07](desktop/07-auto-experience.patch) | Автоматический отбор фактов, исправлений, ошибок и решений локальной моделью / Local evidence-based cross-chat learning. |
| [08](desktop/08-private-cloud-review.patch) | Локальная проверка ответов Роя и FreeLLM, обезличенные подсказки / Local answer review and fixed, anonymous task hints. |
| [09](desktop/09-swarm-picker.patch) | Компактный выбор помощников без NeoHorse, RSI в фоне / Compact helper picker, background memory. |
| [10](desktop/10-free-settings.patch) | Значки, параметры FreeLLM и отдельный облачный мастер-промпт / FreeLLM badges, model presets and cloud-only master prompt. |
| [11](desktop/11-translation-match.patch) | Быстрая проверка шаблонов перевода и числовых полей по мотивам [#11772](https://github.com/Niko1221/Strata/pull/11772) / Match literal edges before regex, restrict count slots to numbers. |
| [12](desktop/12-glimmer-free.patch) | Профиль Glimmer и подбор бесплатных моделей по AA и HLE / Glimmer profile and ranked Kilo catalog. |
| [13](desktop/13-five-helpers.patch) | Пять одновременных помощников и ведущий, проверка шести ответов / Five concurrent helpers plus leader and six-answer review. |
| [14](desktop/14-glimmer-draft.patch) | Очистка устаревшего drafting=off / Clear stale Glimmer draft selection (#12263). |
| [15](desktop/15-windows-start.patch) | Проверка порта до открытия БД / Check the host port before starting workers on Windows. |
| [16](desktop/16-focus.patch) | Фокус при возврате в чат / Alt+Tab focus (#12255). |
| [17](desktop/17-host-compat.patch) | Согласование версий, зеркала и тестов Windows / Package version, mirror and Windows junction test. |
| [18](desktop/18-compaction.patch) | Автокомпакт, проверка синтаксиса и динамический размер теста переполнения / Retention plugin, syntax check and calibrated overflow test. |
| [19](desktop/19-agent-display.patch) | Имя выбранной модели без расширения доступа помощников / Display names independent of delegation permissions. |
| [20](desktop/20-harness-stop.patch) | Завершение запуска при остановке задания / Close a pending Harness startup without orphaning the child process. |
| [21](desktop/21-win32-hardware.patch) | Нативное определение CPU и GPU / Native Windows hardware probe with fallback. |
| [22](desktop/22-kilo-503.patch) | При HTTP 503 переход на выбранный резерв до начала вывода / Skip unavailable Kilo routes for this turn before response output. |
| [23](desktop/23-memory-ledger.patch) | Локальная память проектов, обработка сжатия и навыки после трёх проверок / Local project memory, successful compaction hooks and evidence-based skills. |
| [24](desktop/24-kilo-ultra.patch) | Kilo · Nemotron 3 Ultra 550B вместо Nano Omni / Replace Nano Omni with Ultra, migrate saved model selections. |
| [25](desktop/25-memory-query.patch) | Один запрос кандидатов SQLite на ход / Reuse one scoped candidate set for both rankings in a turn. |
| [26](desktop/26-window-caption.patch) | Панель заголовка Windows и штатные кнопки / Restore title bar, drag and shell controls on Windows. |

Уже в main / Included upstream · [AVX1 PLE #5830](https://github.com/Niko1221/Strata/commit/dee9d8357) · [sm_61 INT8 #7775](https://github.com/Niko1221/Strata/commit/b569fd723). No duplicate patches. Windows packaging lives in legacy-p40/desktop/installer.
