# Strata Desktop · Tesla P40

[Windows x64 Setup + SHA256SUMS](https://github.com/aktalascloud/strata-legacy-gpu/releases/latest) · [Русский](#русский) · [English](#english) · [CUDA patch](legacy-p40/patches/engine/03-p40-hc-wide.patch) · [Build](legacy-p40/desktop/installer/README.md) · [Upstream](https://github.com/Niko1221/Strata/tree/464a7bde8c67caf98a65a971fa8bc9856720941c)

**Desktop 0.2.44 r5 · Engine 0.1.96 · Windows x64 · Tesla P40 sm_61 · CUDA 12.9 · Ivy Bridge AVX/F16C**

[GGUF build / Сборка](legacy-p40/glimmer/) · [r5 · Raw data / Замеры](legacy-p40/research/glimmer-p40-r5.json) · [r3](legacy-p40/research/glimmer-p40-r3.json) · [28 patches](legacy-p40/patches/index.json)

[OpenUncensored BF16](https://huggingface.co/OpenUncensored/Muse-Glimmer-1.5-30B-Uncensored/tree/efcdce88c6f18667ce7e03fc3b03a910c06586ef) · [GSQ-RCO IQ3_S](https://huggingface.co/ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF/blob/910b6e20c9764098ef08b708df2e2be98a3c8394/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_S.gguf) · [DFlash2 Q4_K](https://huggingface.co/ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF/blob/910b6e20c9764098ef08b708df2e2be98a3c8394/dflash-Muse-Glimmer-1.5-30B-Q4_K.gguf) · [mmproj Q8_0](https://huggingface.co/ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF/blob/910b6e20c9764098ef08b708df2e2be98a3c8394/mmproj-Muse-Glimmer-1.5-30B-Q8_0.gguf)

| Glimmer · DFlash2 ×7 | Prefill tok/s | Decode tok/s | Short decode | Long decode | Est. seconds/request |
|---|---:|---:|---:|---:|---:|
| r4 | 271.39 | 34.53 | 37.75 | 31.58 | 12.264 |
| **r5** | **277.79** | **35.84** | **39.20** | **32.76** | **11.926** |

## Русский

**r5 · Tesla P40 и два Xeon E5-2697 v2.** Изменён бюджет регистров CUDA при проверке черновика DFlash2 ×7. На 32 запросах без кэша генерация ускорилась на 3,8%. Сумма времени префилла и генерации сократилась на 2,8%. Токены ответов и число принятых токенов совпали. Ядро префилла прежнее, его показатели менялись между прогонами.

CPU Vision на 16 потоках с более широкими панелями AVX1. Среднее время кодирования 448×448 снизилось с 22,20 до 18,15 с, 672×392 — с 33,24 до 30,31 с. Выходные векторы совпали побайтно. Вторая серия шла во время упаковки. Окно 256К выделено, тестовые запросы занимали 474 и 3966 токенов.

**Muse Glimmer 1.5 30B OpenUncensored** · Для установки выберите папку с `Muse-Glimmer-Open-GSQ-RCO.gguf`. Положите рядом DFlash2 Q4_K и mmproj Q8_0. Setup не содержит весов. Поддержка Swift Qwen4 сохранена.

Гибридный GGUF занимает 16,34 ГиБ. Из локального BF16 заново квантованы 283 матрицы, включая все 104 изменённые. Остальные 448 тензоров взяты из GSQ-RCO IQ3_S. Подбор масштабов снизил относительную ошибку этих 283 матриц с 7,265% до 7,117% по норме Фробениуса. Полное обучение GSQ не проводилось.

**Автоматическая память RSI** · Локальная модель отбирает факты и исправления для проекта. «Сработало» и «не помогло» связываются с предыдущим способом. Агент учитывает проверки после правок. «Не запоминай» исключает сообщение из автообучения. Хранение в локальной SQLite, без изменения весов.

**FreeLLM и Рой** · Выберите ведущего под полем ввода и отметьте до пяти помощников. Кнопка «Выбрать всех» включает все пять Kilo при локальном ведущем. При лимите задача переходит другому выбранному участнику. Локальная модель проверяет ответы FreeLLM и Роя на этом ПК. Оценка модели может быть ошибочной. Отдельная проверка добавляет время и требует загруженной локальной модели.

**Что уходит в облако** · Kilo получает текущий запрос, а в Рое — задания и результаты текущего хода. Из памяти допускаются только готовые общие подсказки по типу задачи. Личные записи, цитаты, история и пользовательские инструкции в них не входят. У Kilo изолированный чат без автоматического доступа к инструментам проекта. Не включайте секреты в отправляемый текст или вложения.

## English

**r5 · Tesla P40 and dual Xeon E5-2697 v2.** Adjusted the CUDA register budget for DFlash2 ×7 verification. Across 32 uncached requests, decode improved by 3.8% and estimated prefill plus decode time fell by 2.8%. Output token IDs and accepted draft counts matched. The prefill kernel is unchanged and rates varied across runs.

Wider AVX1 panels on 16 CPU threads reduced mean vision encoding time from 22.20 to 18.15 s at 448×448 and from 33.24 to 30.31 s at 672×392. Output vectors matched byte for byte. The second series overlapped packaging. 256K allocated, 474 and 3,966 prompt tokens tested.

**Muse Glimmer 1.5 30B OpenUncensored** · Select the folder containing `Muse-Glimmer-Open-GSQ-RCO.gguf`. Put DFlash2 Q4_K and mmproj Q8_0 beside it. No weights are bundled. Swift Qwen4 remains available.

The 16.34 GiB hybrid uses 283 matrices fitted from BF16, including all 104 edited projections. The other 448 tensors come from GSQ-RCO IQ3_S. Relative Frobenius error on the 283 matrices fell from 7.265% to 7.117%. No new GSQ training run.

**Automatic RSI memory** · The local model extracts project facts and corrections locally. Feedback such as “that worked” or “didn't work” is linked to the previous approach. The agent considers post-edit checks. Say “do not remember” to skip automatic learning for a turn. Local SQLite storage, no weight training.

**FreeLLM and Swarm** · Choose a lead below the input and up to five helpers under «Рой». Another selected helper can take over a rate-limited task. The local model reviews FreeLLM and swarm answers locally. Reviews are model judgments, can be wrong, take extra time and require Swift to be loaded.

**Cloud boundary** · Kilo receives the current request and, for swarms, current-turn tasks and results. Only predefined, generic task hints can cross the memory boundary. No personal notes, quotes, history or custom rules are inserted. Kilo chat runs without automatic project tools. Keep secrets out of submitted text and attachments.

## Swift Qwen4

**Swift r2** · [Замеры r2 / Raw data](legacy-p40/research/swift-0244-r2.json) · [UI benchmark](legacy-p40/research/translation-bench.mjs) · [r1](legacy-p40/research/swift-0244-r1.json) · [Benchmark](legacy-p40/research/swift-qwen4-bench.mjs) · [22 patches](legacy-p40/patches/index.json) · [PR #8804](https://github.com/Niko1221/Strata/pull/8804)

**[Сравнение / Results](legacy-p40/research/swift-0235-quants.json)** · Swift Heretic UD-IQ4_XS [GGUF 1](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/blob/6e756eda6afacf513878395e435ba72364288f1d/Swift-Qwen4-35B-A3B-Uncensored-Heretic-UD-IQ4_XS-00001-of-00002.gguf) · [PLE 2](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/blob/6e756eda6afacf513878395e435ba72364288f1d/Swift-Qwen4-35B-A3B-Uncensored-Heretic-UD-IQ4_XS-00002-of-00002.gguf)

Run `node legacy-p40/research/swift-qwen4-bench.mjs local MODEL_ID` with the local Desktop API. Set STRATA_BENCH_WIDE=near for the near-limit prompt. The JSON lists per-request timings, hashes and the tested settings. Nonstandard local benchmark with unlocked clocks.

[HybridSpec on IQ3](legacy-p40/research/swift-0235-repeat.json) · [KV experiments](legacy-p40/research/swift-0235-hybridspec.json) · [Prior Pascal Grid](legacy-p40/research/swift-qwen4-20261216.json)

- **[Swift Heretic (legacy IQ3)](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/tree/6e756eda6afacf513878395e435ba72364288f1d)** · GSQ-RCO IQ3_XXS × 2 + mmproj BF16 + [Loop T2](https://huggingface.co/strata-engine/Qwen4-35B-A3B-Strata/blob/7075570aadec5c33168c9295521d032bc2b83c48/Qwen4-35B-A3B-Loop.safetensors). Отдельная папка, имена исходные. Use a separate folder and keep original names.
- **Tanarchy** · [GGUF 1](https://huggingface.co/tanarchy/Qwen4-35B-A3B-Uncensored-GSQ-RCO-GGUF/blob/26df5ebf9e55cadc171426085f9344b3d7e6939d/Qwen4-35B-A3B-Uncensored-GSQ-RCO-IQ3_XXS-00001-of-00002.gguf) · [GGUF 2 · PLE Q8_0](https://huggingface.co/ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF/blob/5ad37d0645bfce69cab202c1077fad1243e25bed/ngram/Qwen4-35B-A3B-ngram-Q8_0.gguf) · [Loop T2](https://huggingface.co/strata-engine/Qwen4-35B-A3B-Strata/blob/7075570aadec5c33168c9295521d032bc2b83c48/Qwen4-35B-A3B-Loop.safetensors)
- **Tanarchy PLE filename / Имя PLE Tanarchy** · `Qwen4-35B-A3B-Uncensored-GSQ-RCO-IQ3_XXS-00002-of-00002.gguf`
- **DFlash2** · [Source](https://huggingface.co/RadixArk/Qwen4-35B-A3B-Dflash2/tree/162f0a55c9d0649a91eaf7d4514df15f6c5c95c8) · [Packer](terminal/tools/dflash2_pack.py) · `--q4_0-selector` · `qwen4-35b-a3b-dflash2.q4_0-selq4.pack`
- **Vision** · [mmproj Q8_0](https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF/blob/a13293c9b6e09d4a3d767b3f5cad8e0b8491eb11/mmproj-Qwen4-35B-A3B-Q8_0.gguf) · CPU × 16
- **Profile / Профиль** · DFlash2 × 4 · confidence 0.50 (Swift), 0.35 (Tanarchy) · VRAM reserve 200 MiB · `STRATA_HC_Q8=1` · `STRATA_HC_Q8_WIDE=1`
- **OpenAI API** · `http://127.0.0.1:47831/v1`
- **Desktop** · RU/EN · Ponytail · [Патчи / Patches](legacy-p40/patches/README.md) · [FreeLLM / Kilo](https://github.com/Kilo-Org/kilocode/blob/main/packages/kilo-docs/pages/gateway/authentication.md#anonymous-access)

## FreeLLM · Kilo

[Artificial Analysis](https://artificialanalysis.ai/leaderboards/models) · 2026-12-29. Сначала индекс AA, затем HLE для моделей без индекса. AA scores first, then HLE for models without an index. HLE Diamond is excluded. Scores refer to model versions, not independent tests of the Kilo routes.

| Модель / Model | Оценка / Score | Роль / Role |
|---|---:|---|
| [Solar Mini 4.5](https://artificialanalysis.ai/models/solar-mini-4-5) | AA 22.76 | Аналитик / Analyst |
| [Beam 1.0](https://artificialanalysis.ai/models/reflection-beam) · Contributor | AA 15.40 | Критик / Critic |
| [Nemotron 3.5 Super VL](https://artificialanalysis.ai/models/nemotron-3-5-super-vl) | AA 12.51 | Проверяющий / Reviewer |
| [Nemotron 3.5 Lightning](https://artificialanalysis.ai/models/nemotron-3-5-lightning) | HLE 10.57% | Архитектор / Architect |
| [Nemotron 3 Nano Omni Reasoning](https://artificialanalysis.ai/models/nemotron-3-nano-omni-30b-a3b) | HLE 4.82% | Исследователь / Researcher |

Beam Contributor может использовать запросы и ответы для обучения. / Beam Contributor may use inputs and outputs for training.

**FreeLLM · r5** · Кнопка со слайдерами открывает параметры каждой модели. Общий мастер-промпт отправляется в Kilo, для помощников требуется отдельная галочка. / Use the sliders next to the model menu for per-model sampling. The shared prompt goes to Kilo. Sending it to helpers requires a separate opt-in.
