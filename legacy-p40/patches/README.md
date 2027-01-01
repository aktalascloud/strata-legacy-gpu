# Strata Desktop · P40

База / Base [0ad1f3d24](https://github.com/Niko1221/Strata/tree/0ad1f3d24c201765f14a0946cff9b4547b2c0daf). Для веб-клиента / Web host only: `git restore --source=464a7bde8c67caf98a65a971fa8bc9856720941c --staged --worktree -- app/host app/desktop/harness-pin.json app/desktop/scripts app/desktop/strata-harness`. Затем / Then apply [index.json](index.json) in order. The desktop branch already includes all changes.

| Патч / Patch | Назначение / Purpose |
|---|---|
| [Engine 01](engine/01-sm61-prefill-dp4a.patch) | Опциональный Q15 DP4A для префилла / Approximate Q15 attention, off by default |
| [Engine 02](engine/02-optional-iq-down-int8-prefill.patch) | INT8 для экспертов / INT8 i-quant down projections |
| [Engine 03](engine/03-p40-hc-wide.patch) | Широкие загрузки Q8 / Pascal HC wide loads |
| [Engine 04](engine/04-hybridspec.patch) | HybridSpec · Qwen4 root checkpoints now upstream |
| [Control 01](control/01-split-gguf-cache-budget.patch) | Бюджет ОЗУ / Split GGUF memory accounting |
| [Control 02](control/02-qwen4-loop-drafting.patch) | Loop T2 с MTP или DFlash2 / Explicit drafting with Loop T2 |
| [Desktop 01](desktop/01-windows-shell.patch) | Оболочка Ivy Bridge / Rust release, native dialogs, tray |
| [Desktop 02](desktop/02-host.patch) | Автозагрузка, ключи, память, Рой / Host, stable endpoints, FreeLLM, document reuse |
| [Desktop 03](desktop/03-ui.patch) | Русский интерфейс и настройки / UI, localization and model profiles |
| [Desktop 04](desktop/04-tests.patch) | Проверки Desktop / Regression tests |

Уже в main / Included upstream · [AVX1 PLE #5830](https://github.com/Niko1221/Strata/commit/dee9d8357) · [sm_61 INT8 #7775](https://github.com/Niko1221/Strata/commit/b569fd723). No duplicate patches. Windows packaging lives in legacy-p40/desktop/installer.

[Engine 05](engine/04-hybridspec.patch) · [HybridSpec by Nils Jannasch](https://github.com/Niko1221/Strata/pull/10246) · MSVC C1061 fix. Swift автоматически выбирает окно DFlash2 при включённом STRATA_HYBRIDSPEC=1. Adaptive DFlash2 width for Swift. Set STRATA_HYBRIDSPEC=0 to disable.

[Engine 06](engine/04-hybridspec.patch) · [sm_61 PR #13](https://github.com/7mz4-dev/sm_61-Strata-Special-Kernels/pull/13) · Исправление вывода % / Escape literal percent in --help.

[Engine 07](engine/01-sm61-prefill-dp4a.patch) · Порог объединения операций на префилле IQ4_XS / STRATA_PF_FUSION_MIN_T limits four opt-in fusion paths to chunks of at least 512 tokens in the Swift IQ4_XS profile. Unset retains upstream behavior.

[Engine 08](engine/08-portable-diagnostics.patch) · Убирает путь сборки из диагностики CUDA и ссылки на PDB / Omit local build paths from CUDA errors and the Windows PDB reference.

Учёт изображений DFlash2 теперь в main / DFlash2 image matching is upstream.

[Desktop 05](desktop/05-swarm.patch) · Роли Роя, локальный помощник, резерв при лимите, Ponytail / Chat swarm roles, local helper, quota fallback and Ponytail.

[Desktop 06](desktop/06-rsi.patch) · Локальные уроки RSI и проверка после правок / Workspace lessons and post-edit verification.

[Desktop 07](desktop/07-auto-experience.patch) · Автоматический отбор фактов, исправлений, ошибок и решений локальной моделью / Local evidence-based cross-chat learning.

[Desktop 08](desktop/08-private-cloud-review.patch) · Локальная проверка ответов Роя и FreeLLM, обезличенные подсказки / Local answer review and fixed, anonymous task hints.

[Desktop 09](desktop/09-swarm-picker.patch) · Компактный Рой, Intellect-4 вместо NeoHorse, скрыт блок RSI / Compact swarm picker, Intellect-4 replaces NeoHorse, RSI stays active in the background.

[Desktop 10](desktop/10-free-settings.patch) · Значки, параметры FreeLLM и отдельный облачный мастер-промпт / FreeLLM badges, model presets and cloud-only master prompt.

[Desktop 11](desktop/11-translation-match.patch) · Быстрая проверка шаблонов перевода и числовых полей по мотивам [#11772](https://github.com/Niko1221/Strata/pull/11772) / Match literal edges before regex, restrict count slots to numbers.

[12-glimmer-free](desktop/12-glimmer-free.patch) · Glimmer и пять моделей Kilo по AA и HLE / Glimmer and five benchmarked Kilo models.

[10-glimmer-dp4a](engine/10-glimmer-dp4a.patch) · [ibbobud, PR #12087](https://github.com/Niko1221/Strata/pull/12087) · sm_61 Q4_K, общие суммы и векторные загрузки / shared activation sums and vector loads (e9c70a5d9).

[11-vision-avx](engine/11-vision-avx.patch) · CPU Vision 4×16 для Ivy Bridge без FMA / AVX1 CPU vision, 4×16, no FMA.

[13-five-helpers](desktop/13-five-helpers.patch) · Пять одновременных помощников и ведущий, проверка шести ответов / Five concurrent helpers plus leader and six-answer review.

[12-glimmer-sm61-registers](engine/10-glimmer-dp4a.patch) · Бюджет регистров для проверки DFlash2 ×7 на P40 / Register budget for eight-token Q4_K verification on sm_61.

[13-glimmer-vision-panels](engine/11-vision-avx.patch) · Панели AVX1 по 128 столбцов, без изменения разрешения / 128-column AVX1 panels at original resolution.

[Desktop 14](desktop/14-glimmer-draft.patch) · Очистка устаревшего drafting=off / Clear stale Glimmer draft selection (#12263).

[Desktop 15](desktop/15-windows-start.patch) · Проверка порта до открытия БД / Check the host port before starting workers on Windows.

[Desktop 16](desktop/16-focus.patch) · Фокус при возврате в чат / Alt+Tab focus (#12255).

[Desktop 17](desktop/17-host-compat.patch) · Согласование версий, зеркала и тестов Windows / Package version, mirror and Windows junction test.

[Desktop 18](desktop/18-compaction.patch) · Автокомпакт, проверка синтаксиса и динамический размер теста переполнения / Retention plugin, syntax check and calibrated overflow test.

[Desktop 19](desktop/19-agent-display.patch) · Имя выбранной модели без расширения доступа помощников / Display names independent of delegation permissions.

[Desktop 20](desktop/20-harness-stop.patch) · Завершение запуска при остановке задания / Close a pending Harness startup without orphaning the child process.

[Control 03](control/03-muse-grid.patch) · Прямоугольные изображения / Match rectangular grids to C++ log aspect ratio, adapted from [#12542](https://github.com/Niko1221/Strata/pull/12542).

[Desktop 21](desktop/21-win32-hardware.patch) · Нативное определение CPU и GPU / Native Windows hardware probe with fallback.

[Engine 14](engine/14-glimmer-slot-branch.patch) · При смене длинной ветки сохраняет KV в ОЗУ, даже если заголовок общий. Park diverging branches with at least 2,048 replaced tokens and at most 50% overlap. Requires a host slot budget.

[Engine 15](engine/15-avx1-mxfp4-init.patch) · Вычисление MXFP4 при сборке / Initialize the MXFP4 scale table at compile time to avoid BMI2 SHLX before runtime CPU dispatch on Ivy Bridge.

[Engine 16](engine/16-dflash-slot-kv.patch) · DFlash2 сохраняет только подтверждённые строки KV вместе с длинным чатом. Save and restore committed draft rows within the same RAM budget.

[Control 04](control/04-glimmer-cache-metrics.patch) · Счётчики сохранений и восстановлений Glimmer / Glimmer park and restore counters from [PR #12953](https://github.com/Niko1221/Strata/pull/12953), 57cbbd4fa.

[Desktop 22](desktop/22-kilo-503.patch) · При HTTP 503 переход на выбранный резерв до начала вывода / Skip unavailable Kilo routes for this turn before response output.
