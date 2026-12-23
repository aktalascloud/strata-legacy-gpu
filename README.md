# Strata Desktop · Tesla P40

[Windows x64 Setup + SHA256SUMS](https://github.com/aktalascloud/strata-legacy-gpu/releases/latest) · [Русский](#русский) · [English](#english) · [CUDA patch](legacy-p40/patches/engine/03-p40-hc-wide.patch) · [Build](legacy-p40/desktop/installer/README.md) · [Upstream](https://github.com/Niko1221/Strata/tree/715c2c3b1d19d4b87b1a930e20a3286d25765d11)

**Swift Qwen4 Heretic 35B IQ4_XS · Loop T2 · DFlash2 · 256K INT8 KV**

Windows x64 · Tesla P40 24 GiB (sm_61) · CUDA 12.9 · Ivy Bridge AVX/F16C · Desktop 0.2.40 · Engine 0.1.92 (main)

**Setup r2** · [Замеры / Raw data](legacy-p40/research/swift-0240-r1.json) · [Benchmark](legacy-p40/research/swift-qwen4-bench.mjs) · [17 patches](legacy-p40/patches/index.json) · [PR #8804](https://github.com/Niko1221/Strata/pull/8804)

**[Сравнение / Results](legacy-p40/research/swift-0235-quants.json)** · Swift Heretic UD-IQ4_XS [GGUF 1](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/blob/6e756eda6afacf513878395e435ba72364288f1d/Swift-Qwen4-35B-A3B-Uncensored-Heretic-UD-IQ4_XS-00001-of-00002.gguf) · [PLE 2](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/blob/6e756eda6afacf513878395e435ba72364288f1d/Swift-Qwen4-35B-A3B-Uncensored-Heretic-UD-IQ4_XS-00002-of-00002.gguf)

| P40 · IQ4_XS · cold | Requests | Prefill tok/s | Decode tok/s | Median decode | Seconds / request |
|---|---:|---:|---:|---:|---:|
| 0.1.88 | 12 | 646.37 | 59.60 | 60.85 | 10.163 |
| **0.1.92** | **16** | **665.72** | **60.12** | **60.70** | **9.898** |
| SM61_PERF=0 | 8 | 664.65 | 60.53 | 60.90 | 9.897 |
| PLE_COMPACT=0 | 8 | 652.64 | 59.40 | 59.00 | 10.084 |

## Русский

Установщик без весов. Поддерживает Swift Heretic UD-IQ4_XS и прежние варианты IQ3_XXS. Выберите папку с двумя GGUF и Loop T2. Для измеренного профиля нужны также DFlash2 и BF16 mmproj. Автозапуск при входе в Windows. На P40 все 10 240 экспертов в VRAM, PLE в ОЗУ. Резерв 200 МиБ, Vision CPU ×16, бюджет 1024 токена.

**Память RSI**. В локальном чате напишите `Запомни урок [сборка]: проверяй хеши после упаковки`. Повторите с той же темой для исправления. Заметки хранятся в SQLite по проектам. Агент сохраняет краткое описание исправления после успешной проверки за правкой. Swift использует память и при сборке ответа Роя. Подзадачи формируются до добавления памяти. Веса модели не меняются.

**Рой**. Под полем ввода выберите ведущего, нажмите «Рой», отметьте до четырёх участников и сохраните. Swift может руководить или помогать Kilo. Роли и ход работы видны в чате. При лимите помощника его задачу получает другой выбранный участник. При лимите ведущего до начала ответа резерв получает текущий запрос и заметки без истории. При смене ведущего проверьте выбор заново. Только текст без вложений и инструментов. Kilo передаёт данные внешним провайдерам. Не отправляйте секреты. Для программирования подключён Ponytail.

44 холодных запроса, 815–9758 входных токенов. Все хеши ответов и рассуждений совпали для одинаковых входов. Префилл выше на 3%, медиана генерации почти не изменилась. Часть серий совпала со сборкой и тестами. Ускорение от отдельных флагов sm_61 не подтверждено. 256К — настройка окна. [Проверка DFlash2 с разными изображениями](https://github.com/Niko1221/Strata/pull/10884) прошла на P40.

## English

No weights bundled. Select a folder containing both Swift Heretic UD-IQ4_XS shards and Loop T2. Add DFlash2 and BF16 mmproj to match these tests. Legacy IQ3_XXS profiles remain supported. Windows sign-in startup, 200 MiB reserve, CPU vision ×16 with a 1024-token image budget.

**Local RSI memory**. Use `Запомни урок [build]: check hashes after packaging` with a local lead. Repeat the topic to correct it. Project notes persist in SQLite. The agent records fix summaries after a successful post-edit check. Swift recalls notes for local chat and final swarm synthesis, after delegation. No weight training.

**Swarm**. Select a lead model under the input, open «Рой», check up to four helpers and save. Swift can lead or assist Kilo. The chat displays roles and progress. A rate-limited helper hands its task to another selected participant. If Kilo hits a limit before answering, its replacement receives the current request and notes without history. Review selections after switching leaders. Text only, no tools or attachments. Kilo routes data to external providers. Keep secrets out. Ponytail is included for coding.

44 cold requests with 815–9758 input tokens. Per-prompt answer and reasoning hashes matched. Prefill rose 3%, median decode barely changed. Some rounds overlapped builds and tests. No isolated speed claim for the sm_61 switches. 256K is the configured window. [DFlash2 image identity tests](https://github.com/Niko1221/Strata/pull/10884) passed on P40.

Run `node legacy-p40/research/swift-qwen4-bench.mjs local MODEL_ID` with the local Desktop API. Set STRATA_BENCH_WIDE=near for the near-limit prompt. The JSON lists changed settings, per-request timings, hashes, OCR and slower trials. Nonstandard local benchmark with unlocked clocks.

[HybridSpec on IQ3](legacy-p40/research/swift-0235-repeat.json) · [KV experiments](legacy-p40/research/swift-0235-hybridspec.json) · [Prior Pascal Grid](legacy-p40/research/swift-qwen4-20261216.json)

- **[Swift Heretic (legacy IQ3)](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/tree/6e756eda6afacf513878395e435ba72364288f1d)** · GSQ-RCO IQ3_XXS × 2 + mmproj BF16 + [Loop T2](https://huggingface.co/strata-engine/Qwen4-35B-A3B-Strata/blob/7075570aadec5c33168c9295521d032bc2b83c48/Qwen4-35B-A3B-Loop.safetensors). Отдельная папка, имена исходные. Use a separate folder and keep original names.
- **Tanarchy** · [GGUF 1](https://huggingface.co/tanarchy/Qwen4-35B-A3B-Uncensored-GSQ-RCO-GGUF/blob/26df5ebf9e55cadc171426085f9344b3d7e6939d/Qwen4-35B-A3B-Uncensored-GSQ-RCO-IQ3_XXS-00001-of-00002.gguf) · [GGUF 2 · PLE Q8_0](https://huggingface.co/ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF/blob/5ad37d0645bfce69cab202c1077fad1243e25bed/ngram/Qwen4-35B-A3B-ngram-Q8_0.gguf) · [Loop T2](https://huggingface.co/strata-engine/Qwen4-35B-A3B-Strata/blob/7075570aadec5c33168c9295521d032bc2b83c48/Qwen4-35B-A3B-Loop.safetensors)
- **Tanarchy PLE filename / Имя PLE Tanarchy** · `Qwen4-35B-A3B-Uncensored-GSQ-RCO-IQ3_XXS-00002-of-00002.gguf`
- **DFlash2** · [Source](https://huggingface.co/RadixArk/Qwen4-35B-A3B-Dflash2/tree/162f0a55c9d0649a91eaf7d4514df15f6c5c95c8) · [Packer](terminal/tools/dflash2_pack.py) · `--q4_0-selector` · `qwen4-35b-a3b-dflash2.q4_0-selq4.pack`
- **Vision** · [mmproj Q8_0](https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF/blob/a13293c9b6e09d4a3d767b3f5cad8e0b8491eb11/mmproj-Qwen4-35B-A3B-Q8_0.gguf) · CPU × 16
- **Profile / Профиль** · DFlash2 × 4 · confidence 0.50 (Swift), 0.35 (Tanarchy) · VRAM reserve 200 MiB · `STRATA_HC_Q8=1` · `STRATA_HC_Q8_WIDE=1`
- **OpenAI API** · `http://127.0.0.1:47831/v1`
- **Desktop** · RU/EN · Ponytail · [Патчи / Patches](legacy-p40/patches/README.md) · [FreeLLM / Kilo](https://github.com/Kilo-Org/kilocode/blob/main/packages/kilo-docs/pages/gateway/authentication.md#anonymous-access)

FreeLLM · Flint v1.1 (критик / critic), Solar Mini 4.5 (аналитик / analyst), Nemotron 3.5 Super VL (проверяющий / reviewer), Nemotron 3 Ultra 550B (архитектор / architect). [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models) · AA означает округлённый индекс / rounded score. Проверены без ключа / anonymous requests verified. Availability varies.
