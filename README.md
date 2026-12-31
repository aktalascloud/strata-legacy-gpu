# Strata Desktop · Tesla P40

[Windows x64 Setup + SHA256SUMS](https://github.com/aktalascloud/strata-legacy-gpu/releases/latest) · [Русский](#русский) · [English](#english) · [CUDA patch](legacy-p40/patches/engine/03-p40-hc-wide.patch) · [Build](legacy-p40/desktop/installer/README.md) · [Upstream](https://github.com/Niko1221/Strata/tree/0ad1f3d24c201765f14a0946cff9b4547b2c0daf)

**Desktop 0.2.48 r1 · Engine 0.1.100 · Windows x64 · Tesla P40 sm_61 · CUDA 12.9 · Ivy Bridge AVX/F16C**

[GGUF build / Сборка](legacy-p40/glimmer/) · [0.2.48 · Raw data / Замеры](legacy-p40/research/glimmer-p40-0248.json) · [0.2.46](legacy-p40/research/glimmer-p40-0246.json) · [r5](legacy-p40/research/glimmer-p40-r5.json) · [r3](legacy-p40/research/glimmer-p40-r3.json) · [33 patches](legacy-p40/patches/index.json)

[OpenUncensored BF16](https://huggingface.co/OpenUncensored/Muse-Glimmer-1.5-30B-Uncensored/tree/efcdce88c6f18667ce7e03fc3b03a910c06586ef) · [GSQ-RCO IQ3_S](https://huggingface.co/ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF/blob/910b6e20c9764098ef08b708df2e2be98a3c8394/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_S.gguf) · [DFlash2 Q4_K](https://huggingface.co/ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF/blob/910b6e20c9764098ef08b708df2e2be98a3c8394/dflash-Muse-Glimmer-1.5-30B-Q4_K.gguf) · [mmproj Q8_0](https://huggingface.co/ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF/blob/910b6e20c9764098ef08b708df2e2be98a3c8394/mmproj-Muse-Glimmer-1.5-30B-Q8_0.gguf)

| P40 · two alternating 3969-token chats | Cached tokens | Prefill s | Decode tok/s | Total s |
|---|---:|---:|---:|---:|
| 0.1.100 before patch 14 | 140 | 16.57 | 31.81 | 21.41 |
| **0.1.100 with patch 14** | **3954** | **0.19** | **23.19** | **6.99** |

## Русский

**Длинные чаты** · Возврат к диалогу в 3,06 раза быстрее на этих запросах. При смене ветки движок сохраняет KV в ОЗУ даже при общем заголовке. Лимит 2048 МиБ. Новая логика включается при замене от 2048 токенов и совпадении до половины предыдущей ветки. На восьми возвратах префилл стал быстрее, генерация после восстановления замедлилась. Все проверяемые числа верны, последовательности токенов могут отличаться. Короткие чаты не ускорились (5,37 → 5,68 с).

**Без кэша** · 35,16 токена/с генерации. Стабильного прироста относительно 0.1.98 нет. Окно 256К выделено, использованы запросы на 474 и 3966 токенов. Профиль DFlash2 ×7, префилл 512, Q8_0, CPU Vision до 16 потоков.

**Windows** · Оболочка и движки из main 0ad1f3d24. Веб-клиент и Harness на базе 0.2.44 с [патчами](legacy-p40/patches/). Исправлен запуск без BMI2, добавлен нативный опрос оборудования и уточнён расчёт токенов прямоугольных изображений по [PR #12542](https://github.com/Niko1221/Strata/pull/12542).

**Muse Glimmer 1.5 30B OpenUncensored** · Для установки выберите папку с `Muse-Glimmer-Open-GSQ-RCO.gguf`. Положите рядом DFlash2 Q4_K и mmproj Q8_0. Setup не содержит весов. Поддержка Swift Qwen4 сохранена.

Гибридный GGUF занимает 16,34 ГиБ. Из локального BF16 заново квантованы 283 матрицы, включая все 104 изменённые. Остальные 448 тензоров взяты из GSQ-RCO IQ3_S. Подбор масштабов снизил относительную ошибку этих 283 матриц с 7,265% до 7,117% по норме Фробениуса. Полное обучение GSQ не проводилось.

**Автоматическая память RSI** · Локальная модель отбирает факты и исправления для проекта. «Сработало» и «не помогло» связываются с предыдущим способом. Агент учитывает проверки после правок. «Не запоминай» исключает сообщение из автообучения. Хранение в локальной SQLite, без изменения весов.

**FreeLLM и Рой** · Выберите ведущего под полем ввода и отметьте до пяти помощников. Кнопка «Выбрать всех» включает все пять Kilo при локальном ведущем. При лимите задача переходит другому выбранному участнику. Локальная модель проверяет ответы FreeLLM и Роя на этом ПК. Оценка модели может быть ошибочной. Отдельная проверка добавляет время и требует загруженной локальной модели.

**Что уходит в облако** · Kilo получает текущий запрос, а в Рое — задания и результаты текущего хода. Из памяти допускаются только готовые общие подсказки по типу задачи. Личные записи, цитаты, история и пользовательские инструкции в них не входят. У Kilo изолированный чат без автоматического доступа к инструментам проекта. Не включайте секреты в отправляемый текст или вложения.

## English

**Switching long chats** · 3.06× faster end to end on this alternating workload. A shared template header no longer prevents parking an old KV branch in up to 2048 MiB of RAM. The additional path requires at least 2048 replaced tokens and at most half overlap. Eight returns per build. Prefill savings outweighed slower decode. All numeric answers matched, generated IDs can differ. Short switches went from 5.37 to 5.68 seconds.

**Uncached** · 35.16 decode tokens/s, no consistent gain over 0.1.98. 256K allocated, 474 and 3966 tokens exercised. DFlash2 ×7, prefill 512, Q8_0, up to 16 CPU vision threads.

**Windows** · Native shell and engines at 0ad1f3d24, [patched](legacy-p40/patches/) 0.2.44 web host and Harness. Includes a pre-dispatch BMI2 startup fix, a native Windows hardware probe and rectangular image accounting adapted from [PR #12542](https://github.com/Niko1221/Strata/pull/12542).

**Muse Glimmer 1.5 30B OpenUncensored** · Select the folder containing `Muse-Glimmer-Open-GSQ-RCO.gguf`. Put DFlash2 Q4_K and mmproj Q8_0 beside it. No weights are bundled. Swift Qwen4 remains available.

The 16.34 GiB hybrid uses 283 matrices fitted from BF16, including all 104 edited projections. The other 448 tensors come from GSQ-RCO IQ3_S. Relative Frobenius error on the 283 matrices fell from 7.265% to 7.117%. No new GSQ training run.

**Automatic RSI memory** · The local model extracts project facts and corrections locally. Feedback such as “that worked” or “didn't work” is linked to the previous approach. The agent considers post-edit checks. Say “do not remember” to skip automatic learning for a turn. Local SQLite storage, no weight training.

**FreeLLM and Swarm** · Choose a lead below the input and up to five helpers under «Рой». Another selected helper can take over a rate-limited task. The local model reviews FreeLLM and swarm answers locally. Reviews are model judgments, can be wrong, take extra time and require a loaded local model.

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

[Artificial Analysis](https://artificialanalysis.ai/leaderboards/models) · 2026-12-31. Сначала индекс AA, затем HLE для моделей без индекса. AA scores first, then HLE for models without an index. HLE Diamond is excluded. Scores refer to model versions, not independent tests of the Kilo routes. All five anonymous routes returned 63 for 9 × 7.

| Модель / Model | Оценка / Score | Роль / Role |
|---|---:|---|
| [Solar Mini 4.5](https://artificialanalysis.ai/models/solar-mini-4-5) | AA 22.76 | Аналитик / Analyst |
| [Beam 1.0](https://artificialanalysis.ai/models/reflection-beam) · Contributor | AA 15.40 | Критик / Critic |
| [Nemotron 3.5 Super VL](https://artificialanalysis.ai/models/nemotron-3-5-super-vl) | AA 12.51 | Проверяющий / Reviewer |
| [Nemotron 3.5 Lightning](https://artificialanalysis.ai/models/nemotron-3-5-lightning) | HLE 10.57% | Архитектор / Architect |
| [Nemotron 3 Nano Omni Reasoning](https://artificialanalysis.ai/models/nemotron-3-nano-omni-30b-a3b) | HLE 4.82% | Исследователь / Researcher |

Beam Contributor может использовать запросы и ответы для обучения. / Beam Contributor may use inputs and outputs for training.

**FreeLLM** · Кнопка со слайдерами открывает параметры каждой модели. Общий мастер-промпт отправляется в Kilo, для помощников требуется отдельная галочка. / Use the sliders next to the model menu for per-model sampling. The shared prompt goes to Kilo. Sending it to helpers requires a separate opt-in.
