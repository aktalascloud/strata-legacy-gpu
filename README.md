# Strata Desktop · Tesla P40

[Windows x64 Setup + SHA256SUMS](https://github.com/aktalascloud/strata-legacy-gpu/releases/latest) · [Русский](#русский) · [English](#english) · [Glimmer CUDA](legacy-p40/patches/engine/10-glimmer-dp4a.patch) · [Build](legacy-p40/desktop/installer/README.md) · [Upstream](https://github.com/Niko1221/Strata/tree/0ad1f3d24c201765f14a0946cff9b4547b2c0daf)

**Desktop 0.2.48 r4 · Engine 0.1.100 · Windows x64 · Tesla P40 sm_61 · CUDA 12.9 · Ivy Bridge AVX/F16C**

[GGUF build / Сборка](legacy-p40/glimmer/) · [r3 · Raw data / Замеры](legacy-p40/research/glimmer-p40-0248-r3.json) · [r2](legacy-p40/research/glimmer-p40-0248-r2.json) · [r1](legacy-p40/research/glimmer-p40-0248.json) · [0.2.46](legacy-p40/research/glimmer-p40-0246.json) · [r5](legacy-p40/research/glimmer-p40-r5.json) · [r3](legacy-p40/research/glimmer-p40-r3.json) · [41 patches / Патчи](legacy-p40/patches/)

[OpenUncensored BF16](https://huggingface.co/OpenUncensored/Muse-Glimmer-1.5-30B-Uncensored/tree/efcdce88c6f18667ce7e03fc3b03a910c06586ef) · [GSQ-RCO IQ3_S](https://huggingface.co/ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF/blob/910b6e20c9764098ef08b708df2e2be98a3c8394/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_S.gguf) · [DFlash2 Q4_K](https://huggingface.co/ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF/blob/910b6e20c9764098ef08b708df2e2be98a3c8394/dflash-Muse-Glimmer-1.5-30B-Q4_K.gguf) · [mmproj Q8_0](https://huggingface.co/ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF/blob/910b6e20c9764098ef08b708df2e2be98a3c8394/mmproj-Muse-Glimmer-1.5-30B-Q8_0.gguf)

| r3 · Glimmer · 256K Q8_0 · DFlash2 ×7 | 512 | 1024 |
|---|---:|---:|
| 3966 tokens · prefill tok/s | 275.19 | **280.58** |
| 3966 tokens · decode tok/s | 33.27 | **34.16** |
| 3966 tokens · engine s | 18.454 | **18.072** |
| 474 tokens · prefill tok/s | 316.18 | 316.52 |
| 474 tokens · decode tok/s | 39.51 | 39.43 |
| 474 tokens · engine s | 5.232 | 5.238 |

| Glimmer · P40 | r1 | r2 |
|---|---:|---:|
| Long chat resume · decode tok/s | 24.34 | **31.68** |
| Long chat resume · wall s | 6.68 | **5.28** |
| Short chat resume · wall s | 5.29 | 5.75 |
| Cold · prefill tok/s, cooldown | 281.52 | 281.68 |
| Cold · decode tok/s, cooldown | 36.7 | 36.68 |
| Cold · wall s, cooldown | 11.73 | 11.73 |

## Русский

**r4 · Окно Windows.** Вернулись заголовок и кнопки свернуть, развернуть, восстановить и закрыть. Перетаскивание и двойной щелчок работают через оболочку. При включённом трее крестик скрывает окно, модель остаётся загруженной.

**r3 · Длинные запросы.** Для новых профилей Glimmer выбран блок префилла 1024. В четырёх запусках ABBA на одной Tesla P40 проверены 16 запросов без повторного использования префикса. Все итоговые ответы совпали. Время рассчитано по скорости движка без загрузки и API. Разница небольшая, на коротком вводе выигрыша нет. Выделено 256К, заполнение окна не проверялось.

[41 патч]](legacy-p40/patches/) · Новые в r3 — память Desktop 23, Nemotron Ultra, одна выборка SQLite для двух этапов поиска и [явное отключение кэша Glimmer](https://github.com/Niko1221/Strata/pull/11603). Обновлены веб-клиент и Python Control, нативные бинарники из r2.


**Проверка r3.** На четырёх одинаковых запросах к API по 878 токенов повторно использовано 0, 877, 877 и 0 токенов при выключенном, включённом, включённом и выключенном кэше. На 300 синтетических записях поиск памяти занял в среднем 6,64 → 5,36 мс для короткого текста и 15,40 → 13,63 мс для длинного.

**r2 · Возврат к длинному чату.** При переключении между двумя диалогами по 3969 токенов Glimmer восстанавливает KV основной модели и DFlash2. На восьми возвратах в каждой сборке генерация ускорилась на 30%, полное время ответа уменьшилось на 21%. Бюджет ОЗУ остался 2048 МиБ. Патч работает на одной видеокарте при сохранении от 2048 токенов.

**Границы замера.** Холодные запросы на 474 и 3966 токенов. В первой серии без охлаждения r2 проиграла 36,40 → 34,66 токена/с. В таблице холодные результаты повторной серии после охлаждения. В первом сравнении короткие переключения замедлились. Все числовые ответы верны, последовательности токенов при восстановлении могут отличаться. 256К выделено, полное заполнение не проверялось.

**Windows** · Оболочка и движки на базе 0ad1f3d24. Веб-клиент и Harness на базе 0.2.44 с [патчами](legacy-p40/patches/). [PR #12953](https://github.com/Niko1221/Strata/pull/12953) добавляет счётчики кэша. При HTTP 503 Рой может передать задачу другому выбранному участнику до начала вывода.

**Muse Glimmer 1.5 30B OpenUncensored** · Для установки выберите папку с `Muse-Glimmer-Open-GSQ-RCO.gguf`. Положите рядом DFlash2 Q4_K и mmproj Q8_0. Setup не содержит весов. Поддержка Swift Qwen4 сохранена.

Гибридный GGUF занимает 16,34 ГиБ. Из локального BF16 заново квантованы 283 матрицы, включая все 104 изменённые. Остальные 448 тензоров взяты из GSQ-RCO IQ3_S. Подбор масштабов снизил относительную ошибку этих 283 матриц с 7,265% до 7,117% по норме Фробениуса. Полное обучение GSQ не проводилось.

**Память и опыт** · Настройки → Открыть память. SQLite, FTS5 и локальные векторы. Общие предпочтения и отдельные записи проектов. После успешного сжатия обновляются журналы. Три независимые проверки разных редакций в разных чатах дают навык. Сбой понижает доверие. «Не запоминай» отключает автоотбор для сообщения. Веса не меняются. [Тесты](app/host/tests/experience-ledger.test.mjs).

**FreeLLM и Рой** · Выберите ведущего под полем ввода и отметьте до пяти помощников. Кнопка «Выбрать всех» включает все пять Kilo при локальном ведущем. При лимите задача переходит другому выбранному участнику. Локальная модель проверяет ответы FreeLLM и Роя на этом ПК. Оценка модели может быть ошибочной. Отдельная проверка добавляет время и требует загруженной локальной модели.

**Что уходит в облако** · Kilo получает текущий запрос, а в Рое — задания и результаты текущего хода. Из памяти допускаются только готовые общие подсказки по типу задачи. Личные записи, цитаты, история и пользовательские инструкции в них не входят. У Kilo изолированный чат без автоматического доступа к инструментам проекта. Не включайте секреты в отправляемый текст или вложения.

## English

**r4 · Windows.** Restores the draggable title bar and minimize, maximize, restore and close buttons. With the tray enabled, closing hides the window and keeps the loaded model running.

**r3 · Long prompts.** New Glimmer profiles use 1024-token prefill chunks. Four ABBA runs on a single Tesla P40 covered 16 uncached requests with matching final answers. Engine time is derived from rates and excludes loading and API overhead. Gains were modest and limited to longer prompts. The 256K window was allocated, not filled.

[41 patches](legacy-p40/patches/) · r3 adds Desktop 23 memory, Nemotron Ultra, a shared SQLite candidate set per turn and [explicit cold Glimmer requests](https://github.com/Niko1221/Strata/pull/11603). Updated web client and Python Control with r2 native binaries.


**r3 checks.** Four identical 878-token API calls reused 0, 877, 877 and 0 tokens with caching off, on, on and off. With 300 synthetic records, memory lookup averaged 6.64 → 5.36 ms on short text and 15.40 → 13.63 ms on long text.

**r2 · Long chat resume.** The single-GPU path now saves committed DFlash2 rows alongside target KV when parking at least 2048 tokens. The RAM cap stays at 2048 MiB. Across eight returns per build between two 3969-token conversations, decode improved 30% and wall time fell 21%.

**Scope.** The first uncached comparison fell from 36.40 to 34.66 tok/s. The table uses a separate cooldown repeat for cold requests (474 and 3966 tokens). Short switches slowed in the first comparison. The numeric answers matched, though restored token sequences can differ. 256K allocated, not filled.

**Windows** · Shell and engines based on 0ad1f3d24 with [patched](legacy-p40/patches/) 0.2.44 web host and Harness. Includes cache counters from [PR #12953](https://github.com/Niko1221/Strata/pull/12953). Kilo HTTP 503 can trigger failover to a selected helper before output begins.

**Muse Glimmer 1.5 30B OpenUncensored** · Select the folder containing `Muse-Glimmer-Open-GSQ-RCO.gguf`. Put DFlash2 Q4_K and mmproj Q8_0 beside it. No weights are bundled. Swift Qwen4 remains available.

The 16.34 GiB hybrid uses 283 matrices fitted from BF16, including all 104 edited projections. The other 448 tensors come from GSQ-RCO IQ3_S. Relative Frobenius error on the 283 matrices fell from 7.265% to 7.117%. No new GSQ training run.

**Memory** · Manage notes in Settings. SQLite with FTS5 and local feature vectors separates shared preferences from project records. Successful compaction consolidates observations. Three independent checks across chats and file revisions promote a method to a skill. Failures reduce confidence. Say “do not remember” to skip automatic capture. No weight training. [Tests](app/host/tests/experience-ledger.test.mjs).

**FreeLLM and Swarm** · Choose a lead below the input and up to five helpers under «Рой». Another selected helper can take over a rate-limited task. The local model reviews FreeLLM and swarm answers locally. Reviews are model judgments, can be wrong, take extra time and require a loaded local model.

**Cloud boundary** · Kilo receives the current request and, for swarms, current-turn tasks and results. Only predefined, generic task hints can cross the memory boundary. No personal notes, quotes, history or custom rules are inserted. Kilo chat runs without automatic project tools. Keep secrets out of submitted text and attachments.

## Swift Qwen4

**Swift r2** · [Замеры r2 / Raw data](legacy-p40/research/swift-0244-r2.json) · [UI benchmark](legacy-p40/research/translation-bench.mjs) · [r1](legacy-p40/research/swift-0244-r1.json) · [Benchmark](legacy-p40/research/swift-qwen4-bench.mjs) · [PR #8804](https://github.com/Niko1221/Strata/pull/8804)

**[Сравнение / Results](legacy-p40/research/swift-0235-quants.json)** · Swift Heretic UD-IQ4_XS [GGUF 1](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/blob/6e756eda6afacf513878395e435ba72364288f1d/Swift-Qwen4-35B-A3B-Uncensored-Heretic-UD-IQ4_XS-00001-of-00002.gguf) · [PLE 2](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/blob/6e756eda6afacf513878395e435ba72364288f1d/Swift-Qwen4-35B-A3B-Uncensored-Heretic-UD-IQ4_XS-00002-of-00002.gguf)

Run `node legacy-p40/research/swift-qwen4-bench.mjs local MODEL_ID` with the local Desktop API. Set STRATA_BENCH_WIDE=near for the near-limit prompt. The JSON lists per-request timings, hashes and the tested settings. Nonstandard local benchmark with unlocked clocks.

Swift · [HybridSpec](legacy-p40/research/swift-0235-repeat.json) · [Fusion](legacy-p40/research/swift-0235-r2.json) · [INT8](legacy-p40/research/qwen4-p40-int8-prefill-20261212.json) · [DFlash2](legacy-p40/research/qwen4-dflash2-performance-20261212.json)

- **[Swift Heretic (legacy IQ3)](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/tree/6e756eda6afacf513878395e435ba72364288f1d)** · GSQ-RCO IQ3_XXS × 2 + mmproj BF16 + [Loop T2](https://huggingface.co/strata-engine/Qwen4-35B-A3B-Strata/blob/7075570aadec5c33168c9295521d032bc2b83c48/Qwen4-35B-A3B-Loop.safetensors). Отдельная папка, имена исходные. Use a separate folder and keep original names.
- **Tanarchy** · [GGUF 1](https://huggingface.co/tanarchy/Qwen4-35B-A3B-Uncensored-GSQ-RCO-GGUF/blob/26df5ebf9e55cadc171426085f9344b3d7e6939d/Qwen4-35B-A3B-Uncensored-GSQ-RCO-IQ3_XXS-00001-of-00002.gguf) · [GGUF 2 · PLE Q8_0](https://huggingface.co/ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF/blob/5ad37d0645bfce69cab202c1077fad1243e25bed/ngram/Qwen4-35B-A3B-ngram-Q8_0.gguf) · [Loop T2](https://huggingface.co/strata-engine/Qwen4-35B-A3B-Strata/blob/7075570aadec5c33168c9295521d032bc2b83c48/Qwen4-35B-A3B-Loop.safetensors)
- **Tanarchy PLE filename / Имя PLE Tanarchy** · `Qwen4-35B-A3B-Uncensored-GSQ-RCO-IQ3_XXS-00002-of-00002.gguf`
- **DFlash2** · [Source](https://huggingface.co/RadixArk/Qwen4-35B-A3B-Dflash2/tree/162f0a55c9d0649a91eaf7d4514df15f6c5c95c8) · [Packer](terminal/tools/dflash2_pack.py) · `--q4_0-selector` · `qwen4-35b-a3b-dflash2.q4_0-selq4.pack`
- **Vision** · [mmproj Q8_0](https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF/blob/a13293c9b6e09d4a3d767b3f5cad8e0b8491eb11/mmproj-Qwen4-35B-A3B-Q8_0.gguf) · CPU × 16
- **Profile / Профиль** · DFlash2 × 4 · confidence 0.50 (Swift), 0.35 (Tanarchy) · VRAM reserve 200 MiB · `STRATA_HC_Q8=1` · `STRATA_HC_Q8_WIDE=1`
- **OpenAI API** · `http://127.0.0.1:47831/v1`
- **Desktop** · RU/EN · Ponytail · [Патчи / Patches](legacy-p40/patches/README.md) · [FreeLLM / Kilo](https://github.com/Kilo-Org/kilocode/blob/main/packages/kilo-docs/pages/gateway/authentication.md#anonymous-access)

## FreeLLM · Kilo

[Artificial Analysis](https://artificialanalysis.ai/leaderboards/models) · 2027-01-01. Сначала индекс AA, затем HLE для моделей без индекса. AA scores first, then HLE for models without an index. HLE Diamond is excluded. Scores refer to model versions, not independent tests of the Kilo routes. Availability varies. A listed free route can return HTTP 503.

| Модель / Model | Оценка / Score | Роль / Role |
|---|---:|---|
| [Solar Mini 4.5](https://artificialanalysis.ai/models/solar-mini-4-5) | AA 22.76 | Аналитик / Analyst |
| [Beam 1.0](https://artificialanalysis.ai/models/reflection-beam) · Contributor | AA 15.40 | Критик / Critic |
| [Nemotron 3.5 Super VL](https://artificialanalysis.ai/models/nemotron-3-5-super-vl) | AA 12.51 | Проверяющий / Reviewer |
| [Nemotron 3 Ultra 550B](https://artificialanalysis.ai/models/nemotron-3-ultra-550b-a55b) | HLE 28.4% | Исследователь / Researcher |
| [Nemotron 3.5 Lightning](https://artificialanalysis.ai/models/nemotron-3-5-lightning) | HLE 10.57% | Архитектор / Architect |

Beam Contributor может использовать запросы и ответы для обучения. / Beam Contributor may use inputs and outputs for training.

**FreeLLM** · Кнопка со слайдерами открывает параметры каждой модели. Общий мастер-промпт отправляется в Kilo, для помощников требуется отдельная галочка. / Use the sliders next to the model menu for per-model sampling. The shared prompt goes to Kilo. Sending it to helpers requires a separate opt-in.
