# Strata Desktop · Tesla P40

[Windows x64 Setup + SHA256SUMS](https://github.com/aktalascloud/strata-legacy-gpu/releases/latest) · [Русский](#русский) · [English](#english) · [CUDA patch](legacy-p40/patches/engine/03-p40-hc-wide.patch) · [Build](legacy-p40/desktop/installer/README.md) · [Upstream](https://github.com/Niko1221/Strata/tree/464a7bde8c67caf98a65a971fa8bc9856720941c)

**Swift Qwen4 Heretic 35B IQ4_XS · Loop T2 · DFlash2 · 256K INT8 KV**

Windows x64 · Tesla P40 24 GiB (sm_61) · CUDA 12.9 · Ivy Bridge AVX/F16C · Desktop 0.2.44 · Engine 0.1.96 (main)

**Setup r2** · [Замеры r2 / Raw data](legacy-p40/research/swift-0244-r2.json) · [UI benchmark](legacy-p40/research/translation-bench.mjs) · [r1](legacy-p40/research/swift-0244-r1.json) · [Benchmark](legacy-p40/research/swift-qwen4-bench.mjs) · [22 patches](legacy-p40/patches/index.json) · [PR #8804](https://github.com/Niko1221/Strata/pull/8804)

**[Сравнение / Results](legacy-p40/research/swift-0235-quants.json)** · Swift Heretic UD-IQ4_XS [GGUF 1](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/blob/6e756eda6afacf513878395e435ba72364288f1d/Swift-Qwen4-35B-A3B-Uncensored-Heretic-UD-IQ4_XS-00001-of-00002.gguf) · [PLE 2](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/blob/6e756eda6afacf513878395e435ba72364288f1d/Swift-Qwen4-35B-A3B-Uncensored-Heretic-UD-IQ4_XS-00002-of-00002.gguf)

| P40 · IQ4_XS · cold · r1 | Requests | Prefill tok/s | Decode tok/s | Median decode | Seconds / request |
|---|---:|---:|---:|---:|---:|
| 0.1.92 | 12 | 668.76 | 60.05 | 60.7 | 9.862 |
| 0.1.96 | 16 | 664.54 | 60.62 | 61.1 | 9.896 |
| `STRATA_GR_UP75=2` | 8 | 664.66 | 60.64 | 61.15 | 9.893 |
| `STRATA_ARGMAX_ROWS=1` | 8 | 660.9 | 60.87 | 61.3 | 9.93 |
| `STRATA_SELECT_SIMT=2` | 8 | 665.47 | 59.53 | 59.4 | 10.137 |

## Русский

**r2** · В Рое появился Intellect-4. У пяти FreeLLM есть значки и параметры. Общий мастер-промпт для Kilo по умолчанию пустой. Для помощников он включается отдельно. RSI работает в фоне. На 6 000 вызовов перевода в Node медиана снизилась с 328 до 81 мс. Это отдельный тест подписей, без отрисовки окна. На 32 запросах Swift пороги DFlash2 0,35 и 0,65 не дали устойчивого выигрыша. Оставлен 0,50. Генерация 60,85 ток/с, префилл 663,55 ток/с.

Установщик без весов. Поддерживает Swift Heretic UD-IQ4_XS и прежние варианты IQ3_XXS. Выберите папку с двумя GGUF и Loop T2. Для измеренного профиля нужны также DFlash2 и BF16 mmproj. Автозапуск при входе в Windows. На P40 все 10 240 экспертов в VRAM, PLE в ОЗУ. Резерв 200 МиБ, Vision CPU ×16, бюджет 1024 токена.

**Автоматическая память RSI** · Swift отбирает факты и исправления для проекта. «Сработало» и «не помогло» связываются с предыдущим способом. Агент учитывает проверки после правок. «Не запоминай» исключает сообщение из автообучения. Хранение в локальной SQLite, без изменения весов.

**FreeLLM и Рой** · Выберите ведущего под полем ввода и отметьте до четырёх помощников. При лимите задача переходит другому выбранному участнику. Swift проверяет ответы FreeLLM и Роя на этом ПК. Оценка модели может быть ошибочной. Отдельная проверка добавляет время и требует загруженной Swift.

**Что уходит в облако** · Kilo получает текущий запрос, а в Рое — задания и результаты текущего хода. Из памяти допускаются только готовые общие подсказки по типу задачи. Личные записи, цитаты, история и пользовательские инструкции в них не входят. У Kilo изолированный чат без автоматического доступа к инструментам проекта. Не включайте секреты в отправляемый текст или вложения.

В r1 обновлены оба движка и CPU Vision. В r2 эти бинарники сохранены. В main вошло [исправление DFlash2 для Loop](https://github.com/Niko1221/Strata/pull/11245). В Рое Nemotron 3.5 Lightning заменил недоступный Ultra.

52 запроса без кэша, по 815–816 и 9753–9758 входных токенов. Генерация +0,95%, префилл −0,63%, ответ в среднем на 34 мс дольше. Разница мала и может быть шумом. Хеши ответов и рассуждений в основном профиле совпали. Три флага проверены по отдельности и отключены, SELECT_SIMT изменил два ответа из восьми. 256К — размер окна, до предела в этом релизе не тестировали.

## English

**r2** · Five FreeLLM profiles with badges and sampling presets, including Intellect-4. The Kilo prompt starts blank. Sharing it with helpers is opt-in. RSI runs in the background. Median time for 6,000 Russian translation calls fell from 328 to 81 ms in Node. This excludes rendering. Across 32 uncached Swift requests neither alternative DFlash2 threshold showed a reliable gain. Retained 0.50 at 60.85 decode and 663.55 prefill tok/s.

No weights bundled. Select a folder containing both Swift Heretic UD-IQ4_XS shards and Loop T2. Add DFlash2 and BF16 mmproj to match these tests. Legacy IQ3_XXS profiles remain supported. Windows sign-in startup, 200 MiB reserve, CPU vision ×16 with a 1024-token image budget.

**Automatic RSI memory** · Swift extracts project facts and corrections locally. Feedback such as “that worked” or “didn't work” is linked to the previous approach. The agent considers post-edit checks. Say “do not remember” to skip automatic learning for a turn. Local SQLite storage, no weight training.

**FreeLLM and Swarm** · Choose a lead below the input and up to four helpers under «Рой». Another selected helper can take over a rate-limited task. Swift reviews FreeLLM and swarm answers locally. Reviews are model judgments, can be wrong, take extra time and require Swift to be loaded.

**Cloud boundary** · Kilo receives the current request and, for swarms, current-turn tasks and results. Only predefined, generic task hints can cross the memory boundary. No personal notes, quotes, history or custom rules are inserted. Kilo chat runs without automatic project tools. Keep secrets out of submitted text and attachments.

The CUDA engines and CPU Vision were rebuilt in r1 and remain unchanged in r2. Includes the upstream [DFlash2 fix for Loop](https://github.com/Niko1221/Strata/pull/11245). Nemotron 3.5 Lightning replaces the unavailable Ultra in the swarm.

52 uncached requests with 815–816 and 9753–9758 input tokens. Decode +0.95%, prefill −0.63%, mean wall time +34 ms. Differences may be noise. Default answer and reasoning hashes matched. Each flag was tested separately and left unset. SELECT_SIMT changed two of eight answers. 256K is the configured window, not a near-limit test.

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

FreeLLM · Flint v1.1 (критик / critic), Solar Mini 4.5 (аналитик / analyst), Nemotron 3.5 Super VL (проверяющий / reviewer), Nemotron 3.5 Lightning (архитектор / architect). Intellect-4 (исследователь / researcher). [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models) · AA означает округлённый индекс / rounded score. Проверены без ключа / anonymous requests verified. Availability varies.

**FreeLLM · r2** · Кнопка со слайдерами открывает параметры каждой модели. Общий мастер-промпт отправляется в Kilo, для помощников требуется отдельная галочка. / Use the sliders next to the model menu for per-model sampling. The shared prompt goes to Kilo. Sending it to helpers requires a separate opt-in.
