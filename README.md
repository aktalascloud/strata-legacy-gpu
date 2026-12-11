<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="app/host/public/brand/strata-lockup-dark.svg">
    <img src="app/host/public/brand/strata-lockup-light.svg" alt="Strata" width="340">
  </picture>
</p>

<h3 align="center">Run powerful AI on your own computer.</h3>
<p align="center">Chat, code and work with images, locally.</p>

<p align="center">
  <a href="#models">Models</a> · <a href="#install"><b>Install</b></a> ·
  <a href="#hardware">Hardware</a> · <a href="#tools">Tools</a> ·
  <a href="#help">Help</a> · <a href="#support-strata">Support</a>
</p>

<p align="center">
  <a href="https://github.com/Niko1221/Strata/releases/latest"><img src="https://img.shields.io/github/v/release/Niko1221/Strata?label=download&color=0ab887" alt="Download Strata"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/Niko1221/Strata" alt="MIT license"></a>
  <a href="https://github.com/sponsors/Niko1221"><img src="https://img.shields.io/badge/Sponsor-EA4AAA?logo=githubsponsors&logoColor=fff" alt="Sponsor Strata on GitHub Sponsors"></a>
  <a href="https://buymeacoffee.com/strataengine"><img src="https://img.shields.io/badge/Buy_me_a_coffee-FFDD00?logo=buymeacoffee&logoColor=000" alt="Support Strata on Buy Me a Coffee"></a>
</p>

<p align="center"><sub><b>English</b> · <a href="docs/lang/README.zh-CN.md">简体中文</a> · <a href="docs/lang/README.ja.md">日本語</a> · <a href="docs/lang/README.de.md">Deutsch</a> · <a href="docs/lang/README.fr.md">Français</a> · <a href="docs/lang/README.es.md">Español</a> · <a href="docs/lang/README.pt-BR.md">Português</a> · <a href="docs/lang/README.pl.md">Polski</a></sub></p>

**Free, open source, and yours to run.** Use Strata on your desktop or with your favorite coding tools. No account needed.

## Windows · Tesla P40 / Ivy Bridge

This fork targets Windows with a Tesla P40 and Ivy Bridge CPUs. Desktop 0.2.29 uses AVX/F16C, Rust opt-level 3 and fat LTO. The Strata 0.1.78 engine uses CUDA 12.9 (sm_61) and the AVX ISA floor. [Engine build](legacy-p40/build.ps1) · [Desktop patches](legacy-p40/patches/)

Форк для Windows, Tesla P40 и Ivy Bridge. Рабочий профиль Swift IQ3_S использует 256K, Q4 KV, mmap, кириллический словарь MTP, префилл 1536 и резерв 200 МиБ. Desktop сохраняет русскую локализацию, автозагрузку Swift, трей и помощников Роя. Control 0.1.78 учитывает все части GGUF при расчёте бюджета кэша. [PR #7579](https://github.com/Niko1221/Strata/pull/7579)

### Swift IQ3_S on P40, 2026-12-10

Desktop 0.2.29, Flash-Next engine 0.1.78 from `7db50583`, one Tesla P40, CUDA 12.9, Ivy Bridge AVX, Q2 MTP 3 and a 256K window. Two cold requests per workload and variant. Times are mean prefill plus generation, with zero reused prompt tokens.

| Variant / Вариант | 642 + 192 | 7467 + 384 | Code copy / Копирование кода, 1739 + 384 |
|---|---:|---:|---:|
| Engine baseline / База | 9.55 s | 30.46 s | 14.52 s |
| [PR #8950](https://github.com/Niko1221/Strata/pull/8950), IQ3 sign negation | 8.42 s | 30.84 s | 14.52 s |
| Suffix v2, lookup windows 6 and 8 | 9.83 s | 28.54 s | 12.94 s |

The first suffix v2 series used `--lookup-max-t 8` and `--lookup-sizes 6,8` and took 5.9% less engine time. Both code-copy outputs had the same SHA-256 across all variants. Mean decode speed for the long requests rose from 28.3 to 33.2 tokens/s. PR #8950 passed six CUDA parity tests. Its two long requests took 31.86 and 29.82 seconds, against 30.00 and 30.91 seconds in the baseline.

After a fresh Windows autostart command, the selected profile averaged 8.62, 28.25 and 13.07 seconds over the same short, long and code-copy workloads. The copied bytes matched again. Text and image OCR passed. Both series improved the long and code-copy workloads. The short-request difference changed direction.

В профиле включён расширенный поиск по суффиксу. Длинные запросы заняли на 6,3% меньше времени, копирование кода на 10,9% меньше, короткие запросы на 3,0% больше. Эффект [fork alesha-pro](https://github.com/alesha-pro/Strata/) на RTX 3090 относится к Qwen4-35B-A3B, в том числе к повторяющемуся коду. Swift на этой P40 уже проводит все 48 слоёв префилла через INT8, поэтому расширение типов down из [PR #8738](https://github.com/Niko1221/Strata/pull/8738) не добавляет ещё один быстрый путь. Плитки INT8 для Pascal из [PR #7775](https://github.com/Niko1221/Strata/pull/7775) теперь берутся из upstream `b569fd723`.

### CPU prefill share on P40, 2026-12-10

Same Swift IQ3_S profile at 256K, with a fresh process for the second arm and zero prompt cache hits. Two runs per arm at 684 and 8,170 prompt tokens, one at 32,414. Prefill and decode rates use the mean duration of each phase.

| Input + output / Вход + выход | CPU share ON, prefill / decode | CPU share OFF, prefill / decode | Total / Всего, ON → OFF |
|---|---:|---:|---:|
| 684 + 192 | 253.4 / 24.2 tok/s | 246.1 / 28.1 tok/s | 10.62 → 9.62 s |
| 8,170 + 384 | 431.9 / 29.0 tok/s | 381.2 / 31.9 tok/s | 32.16 → 33.47 s |
| 32,414 + 192 | 418.2 / 27.0 tok/s | 352.9 / 32.2 tok/s | 84.60 → 97.82 s |

CPU share stays enabled for long Swift prompts. [PR #9096](https://github.com/Niko1221/Strata/pull/9096) targets a requested prefill chunk that is reduced because of the loan budget. This profile already runs its requested 1536. The VRAM-first logic in [PR #9156](https://github.com/Niko1221/Strata/pull/9156) and [alesha-pro #27](https://github.com/alesha-pro/Strata/pull/27) requires active elastic KV growth. Swift uses streamed KV on this card.

В Swift оставлена помощь CPU на префилле. При её отключении запросы на 8K и 32K заняли на 4,1% и 15,6% больше времени. Проверены upstream `7db50583` и форк alesha-pro `ead3842d`. [PR #28](https://github.com/alesha-pro/Strata/pull/28) уточняет проверку сохранённых сессий Loop. [PR #29](https://github.com/alesha-pro/Strata/pull/29) исправляет освобождение RoPE при разделении слоёв между GPU. Для этих двух PR выигрыша на Swift с одной P40 не установлено.

### Suffix v2 lookup window on P40, 2026-12-10

CPU share on, same Swift build, five matched cold pairs. The 12-token lookup window improved engine time on every pair. MTP's own 3-token window stays in use. Both copy outputs match exactly between the two settings.

| Input + output / Вход + выход | Lookup 6,8 | Lookup 6,8,12 | Reduction / Ускорение по времени |
|---|---:|---:|---:|
| 685 + 192 (1 pair) | 10.01 s | 8.96 s | 10.5% |
| 8,171 + 384 (2 pairs) | 32.89 s | 32.20 s | 2.1% |
| 1,030 + 384, copy (2 pairs) | 10.03 s | 9.57 s | 4.6% |

Рабочие параметры Swift — `STRATA_SUFFIX_V2=1`, `--lookup-max-t 12` и `--lookup-sizes 6,8,12`. На длинных запросах префилл составил 424,6 → 431,4 ток/с, генерация 28,1 → 29,0 ток/с. На копировании генерация выросла с 54,3 до 57,3 ток/с. После применения и перезапуска повторный холодный запрос на 8171 + 384 токена занял 30,72 с при 427,2 и 33,1 ток/с.

### Qwen4 GGUF engine on P40

Run `legacy-p40/build.ps1 -Geometry q4_lite` from an MSVC developer shell with CUDA 12.9. It builds the Qwen4 GGUF engine in a separate directory for sm_61 and AVX. Verified the component manifest, executable start, and geometry on Windows. Model inference on this build still requires a real-model run.

Для Qwen4 GGUF используется отдельный движок `q4_lite`. Для выбранного GSQ-RCO IQ3_XXS нужен второй GGUF с таблицей n-gram Q8_0. Штатная Strata 0.1.78 запускает Loop T2 и MTP раздельно. [Документация Qwen4](https://github.com/Niko1221/Strata/blob/7db50583baa0cb355bcb156cd51651260c771546/docs/QWEN4_35B.md)

### Qwen4 Loop T2 + Cyrillic MTP on P40

The CUDA GGUF run config opt-in `qwen4_loop_mtp` enables both paths. On the Tesla P40, MTP `--spec 2` with a 51,205-token Cyrillic vocabulary preserved the complete answers and reasoning byte for byte across all four cold Q4 KV comparisons against Loop T2. Each length has two Russian prompts. The context window was 262,144, with zero reused prompt tokens and `reasoning_effort=high`.

| Profile / Профиль | Short decode / Генерация | Long decode / Генерация | Short / Long complete response |
|---|---:|---:|---:|
| Loop T2, Q4 KV streaming | 37.6 tok/s | 36.7 tok/s | 6.99 / 23.97 s |
| Cyrillic MTP, Q4 KV streaming | 93.0 tok/s | 85.1 tok/s | 3.53 / 15.82 s |
| Loop T2 + MTP, Q4 KV streaming | 54.6 tok/s | 50.9 tok/s | 5.65 / 22.99 s |
| Loop T2 + MTP, resident INT8 KV | 54.3 tok/s | 54.1 tok/s | 5.58 / 22.69 s |

Short prompts used 815–816 tokens and long prompts used 9,753–9,758. The resident INT8 profile averaged 305.3 and 483.7 tok/s prefill. All four INT8 answers passed the fact checks. INT8 changes the numerical path and may change the wording. A separate cold prompt of 49,244 tokens finished in 109.42 s at 463.8 prefill and 50.1 decode tok/s. A cold near-cap request used 259,608 input and 164 output tokens, finished at EOS in 770.21 s, and passed the fact checks. It ran without OOM at 338.8 prefill and 48.5 decode tok/s.

В рабочем профиле все 10 240 экспертов занимают 11,28 ГиБ VRAM. INT8 KV целиком размещён на P40 при окне 256K. Таблица n-gram Q8_0 занимает 20,3 ГиБ в ОЗУ. Установщик сохраняет профиль Qwen4 с Loop T2, кириллическим MTP 2 и автозапуском Windows. При установке укажите папку с двумя GGUF Tanarchy IQ3_XXS и официальным адаптером Loop T2. [Патч](legacy-p40/patches/control/02-qwen4-loop-mtp.patch) · [Установщик](legacy-p40/desktop/installer/README.md)

The DP4A prefill path screened at 403.3 tok/s on the same 49,244-token INT8 workload during the parallel build. The production profile uses the regular INT8 prefill path. [Measurements](legacy-p40/research/qwen4-loop-mtp-int8-20261211.json)

### DFlash2 with Loop T2 on Pascal

The CUDA GGUF engine's SIMT path ran the RadixArk Q4_0 DFlash2 pack on the P40. Control keeps the explicit draft flags when the run profile sets `drafting` to `dflash2` and `qwen4_loop_dflash2` to `true`. The tested profile uses the Q4_0 selector, `--draft-tap block-input`, `--draft-conf 0.35`, `--spec 4`, the 51,205-token Cyrillic vocabulary and `--draft-fallback none`. The 256K INT8 KV configuration and all 10,240 resident experts fit on the card.

| Loop T2 drafter | Short generation | Long generation | Short / Long full response |
|---|---:|---:|---:|
| Cyrillic MTP 2 | 54.5 tok/s | 54.2 tok/s | 5.59 / 22.69 s |
| DFlash2 window 4 | 58.4 tok/s | 55.4 tok/s | 5.35 / 22.56 s |
| DFlash2 window 6 | 53.5 tok/s | 52.4 tok/s | 5.60 / 22.75 s |

These are two cold Russian prompts per length, with 815–816 and 9,753–9,758 input tokens and complete responses. Window 4 preserved all four answer and reasoning hashes and shortened all four requests. [Measurements](legacy-p40/research/qwen4-dflash2-sm61-20261211.json) · [Control patch](legacy-p40/patches/control/03-qwen4-loop-dflash2.patch)

Для изображений применён Qwen4 mmproj Q8_0 от ggml-org и собственный ридер Strata под AVX/F16C. Ридер работает на CPU в 16 потоков с лимитом 300 токенов изображения. [Проектор](https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF/blob/a13293c9b6e09d4a3d767b3f5cad8e0b8491eb11/mmproj-Qwen4-35B-A3B-Q8_0.gguf)

### Earlier measurements

Engine 0.1.73 on P40, upstream `781d7d55`. Swift IQ3_S, two cold runs per length and variant, 600 + 192 and 7,425 + 384 input/output tokens, 256K window, zero reused tokens. Times include prefill and decode.

| Variant / Вариант | Short / Короткий | Long / Длинный |
|---|---:|---:|
| Prefill 1536, MTP 3 | 7.83 s | 28.35 s |
| [PR #7713](https://github.com/Niko1221/Strata/pull/7713), stage ring 128 | 7.74 s | 28.03 s |
| MTP 2 | 8.31 s | 29.01 s |
| Prefill 3072 | 7.52 s | 28.03 s |

MTP 3 сохранён. У #7713 и префилла 3072 один длинный запрос ускорился, другой замедлился. [#7712](https://github.com/Niko1221/Strata/pull/7712) меняет fused-путь, который Swift на этой P40 не использует.

Desktop 0.2.25, same binary and two cold 7,467 + 384 token requests per setting. Prefill 1536 averaged 27.43 s total (442.4 prefill and 36.4 decode tok/s). Prefill 2048 averaged 28.82 s (421.6 and 35.0 tok/s). The shorter 642 + 192 token requests averaged 7.63 and 7.50 s respectively. The local profile uses 1536 in both saved argument layers.

В Desktop префилл 1536 завершил оба длинных запроса быстрее, в среднем за 27,43 с против 28,82 с при 2048. Префилл 1536 сохранён в обоих слоях настроек.

Swift IQ3_S, 3 cold runs per build, 7,425 input + 384 output tokens. Median prefill/decode on P40 was 439.1/36.1 tok/s on 0.1.69 and 437.8/35.2 tok/s on 0.1.70. · Медианы трёх холодных прогонов на версию: 439,1/36,1 и 437,8/35,2 ток/с.

MTP tuning on Ivy Bridge/P40, 1 GPU, spec window 3. Keep `--spec-min-p 0.50`. With concurrent compiler load, three cold pairs per candidate (7,421 input + 384 output tokens) gave median decode 35.5 vs 28.0 tok/s for 0.50/0.35, and 37.2 vs 36.8 tok/s for 0.50/0.65. A same-threshold repeat produced different text, so answer differences in these runs do not establish a threshold effect.

Проверка MTP на Ivy Bridge/P40, окно 3. Оставлен порог 0,50. Пороги 0,35 и 0,65 не улучшили медиану своих парных серий. Замеры шли при параллельной компиляции.

Rebuilt and deployed the same upstream revision. Three cold runs after restart (7,425 input + 384 output tokens, no cache hits) gave median prefill/decode of 438.4/35.3 tok/s. Text, OCR and one LAN swarm call passed. · После пересборки медианы 438,4/35,3 ток/с. Текст, OCR и LAN-запрос Роя прошли.


Desktop 0.2.24 with the 0.1.72 engine and Control, upstream `03bb4f48`. On the same generated workload, three cold runs gave medians of 394.0/23.9 tok/s on 0.1.70 and 401.2/28.2 tok/s on 0.1.72. Input framing changed from 7,425 to 7,467 tokens (384 output). The prior 0.1.70 series reached 438.4/35.3 tok/s, so these runs do not isolate an engine speedup.

На 0.1.72 прошли запуск Swift на 256K с резервом 200 МиБ, OCR и реальный вызов KoboldCpp в Рое. Новый Control учитывает 77,8 ГиБ обеих частей GGUF вместо 41,8 ГиБ первой части.

The rebuild of `03bb4f48` with the P40 profile gave median prefill/decode of **410.6/31.5 tok/s** on three cold Swift runs (7,467 input and 384 output tokens, zero reused tokens). Text, OCR, the Windows logon command and a LAN swarm request passed. The Desktop fork keeps archived chats until manual deletion.

Повторная сборка `03bb4f48` дала медианы **410,6/31,5 ток/с** на трёх холодных прогонах Swift. Проверены текст, OCR, команда автозапуска Windows и LAN-помощник Роя. Архивные чаты хранятся до ручного удаления.

[PR #7709](https://github.com/Niko1221/Strata/pull/7709) on the same P40: 3,072 bitwise parity cases passed. At width 3 the HC read took 91.4 µs (111.7 µs before). On three matched cold Swift requests, median decode rose from 31.5 to 33.0 tok/s, prefill fell from 410.6 to 387.1 tok/s and median prefill plus decode increased from 30.35 to 31.00 s. The production profile keeps the default kernel.

PR #7709 ускорил чтение гиперсвязей на P40 и прошёл проверку побитового совпадения. Суммарное время длинного запроса выросло на 2,2%, поэтому в рабочем профиле оставлено штатное ядро.

Follow-up on the Tesla P40 with 16 rotating weight sets. At width 3 the full HC read took 115.5 µs with the default kernel, 94.3 µs with PR #7709, and 89.9 µs with the PR's fast down projection and default up projection. Four rows per block with shorter register rings failed to improve the aggregate across widths 1–5. Both tested variants passed all 3,072 bitwise cases. In an OFF–ON–ON–OFF comparison with four fresh starts of the same binary, the down-only mode lost both cold Swift pairs (7,467 input and 384 output tokens). Median prefill/decode was 419.1/31.6 tok/s OFF and 392.4/30.1 tok/s ON. Median prefill plus decode rose from 30.00 to 31.85 s.

Повторная проверка #7709 на P40. Быстрый down со штатным up ускорил проход ядра на холодных весах, но проиграл на обоих длинных запросах Swift. Медиана выросла с 30,00 до 31,85 с. Штатное ядро сохранено.

Pascal prefill now has an opt-in DP4A path for Q4_0, INT8 and K8V4 KV (STRATA_PATTN_DP4A=1). On the P40, an isolated Q4 attention batch at width 2051 went from 0.874 to 0.761 ms. The GPU test passed 150 cases for three KV formats (3,686,400 values, max absolute error 0.00013220, RMSE 0.00000975). On Swift IQ3_S with 0.1.72, swapping the attention path on the same binary moved prefill from 407.7 to 410.4 tok/s across two cold 7,467-token prompts and from 395.6 to 397.0 tok/s on one 29,559-token prompt. Each run generated 384 tokens. The engine defaults to off. The local Swift profile enables the switch, restricted to prefill chunks of at least 512 tokens.

Ускорение DP4A для Pascal доступно через STRATA_PATTN_DP4A=1. Полный префилл Swift почти не изменился. В локальном профиле Swift опция включена для блоков префилла от 512 токенов. [Issue #7703](https://github.com/Niko1221/Strata/issues/7703)

The seven scheduling switches from PR #7706 did not reproduce a decode gain on this Swift setup. At 7,467 input tokens, mean decode over two runs moved from 32.4 to 30.6 tok/s. The 29,559-token single run moved from 30.9 to 26.9 tok/s. The Swift profile keeps its existing scheduler settings. [PR #7706](https://github.com/Niko1221/Strata/pull/7706)

## Models

We recommend **ISTA-DASLab first**, then **Unsloth** and other providers, where a compatible model fits.

<details>
<summary><img src="docs/media/models/qwen.svg" width="22" alt="" align="middle"> &nbsp;<b>Qwen4-35B-A3B</b></summary>

| Pack | Size | Made for |
| --- | --- | --- |
| **Strata Compact** | 11.49 GB | 12 GiB graphics card |
| **Strata Balanced** | 22.64 GB | 24 GiB graphics card |
| **Strata Ultra** | 28.08 GB | 32 GiB graphics card |

**Unsloth:** UD-Q4_K_XL, UD-IQ4_XS, UD-IQ3_XXS.

Every pack starts on a 6 GiB graphics card or a Mac with 16 GiB, and runs faster with more memory.

[Strata packs on Hugging Face](https://huggingface.co/strata-engine/Qwen4-35B-A3B-Strata)

</details>

<details>
<summary><img src="docs/media/models/qwen.svg" width="22" alt="" align="middle"> &nbsp;<b>Qwen3.8-Flash-Next</b></summary>

| Provider | Choices |
| --- | --- |
| **ISTA-DASLab · recommended** | Q2\_0, IQ2\_XS, IQ3\_XXS, IQ3\_S. [Coder: IQ1\_M](docs/MODELS.md#coder) for coding. |
| **Unsloth** | UD-IQ4\_XS, UD-Q4\_K\_XL, UD-Q5\_K\_XL, UD-Q6\_K\_XL, Q8\_0 |
| **Gyro · agentionai** | [Gyro-S, Gyro-M](https://huggingface.co/agentionai/Qwen3.8-Flash-Next-Gyro-GGUF). Lower memory use but slower. |
| **Other options** | [Swift 1.5](docs/MODELS.md#swift-15), [NVFP4](docs/NVFP4.md), [OrcaRouter](docs/ORCA.md) |

[Compare sizes, memory needs and compatibility](docs/MODELS.md).

</details>

<details>
<summary><img src="docs/media/models/hunyuan.svg" width="22" alt="" align="middle"> &nbsp;<b>Tencent Hy4-Flash</b></summary>

| Pack | Your RAM | Graphics card |
| --- | --- | --- |
| **SQ-64** | 64 GiB | 8, 12 or 16 GiB |
| **SQ-96** | 96 GiB | 8 or 12 GiB |
| **SQ-128** | 128 GiB | 8 or 12 GiB |

The number in the name is the RAM the pack is made for.

[Hy4-Flash packs on Hugging Face](https://huggingface.co/strata-engine/Hy4-Flash-Strata)

</details>

<details>
<summary><img src="docs/media/models/qwen.svg" width="22" alt="" align="middle"> &nbsp;<b>Qwen3.6-35B-A3B · Ornith-1.5-35B-A3B</b></summary>

**Unsloth:** UD-Q4_K_XL, UD-Q6_K_XL, Q8_0. These are the currently documented packs for this model.

**Ornith AI (MIT):** Q4_K_M, Q5_K_M, Q6_K, Q8_0. The same architecture and engine path as Qwen3.6-35B-A3B. Catalog entry from eSPiYa's patch.

[Model guide and compatibility](docs/QWEN36.md) · [Ornith sizes and setup](docs/MODELS.md#ornith-15-35b-a3b)

</details>

<details>
<summary><picture><source media="(prefers-color-scheme: dark)" srcset="docs/media/models/thinking-machines-white.png"><img src="docs/media/models/thinking-machines.png" height="22" alt="Thinking Machines" align="middle"></picture> &nbsp;<b>Inkling 2 Mini</b></summary>

| Provider | Choices |
| --- | --- |
| **Strata** | SQ-20 (19.37 GB), SQ-15 (14.35 GB), SQ-10 (10.47 GB) |
| **GSQ-RCO** | IQ3\_S (11.43 GB) |
| **Unsloth** | UD-Q4\_K\_XL (17.63 GB) |

SQ-20 is made for a 24 GiB graphics card, SQ-15 for 16 GiB and SQ-10 for 12 GiB. A 4 GiB card is enough to start.

[Strata packs on Hugging Face](https://huggingface.co/strata-engine/Inkling-2-Mini-Strata) · [GSQ-RCO GGUF file](https://huggingface.co/ISTA-DASLab/Inkling-2-Mini-GSQ-RCO-GGUF) · [Unsloth GGUF files](https://huggingface.co/unsloth/Inkling-2-Mini-GGUF)

</details>

<a id="the-other-sizes"></a>

Not sure what fits? [Choose a model for your computer](docs/MODELS.md#pick-by-memory).

## Install

<a id="option-a-the-strata-app"></a>

### Desktop app

**[Download Strata for Windows, Linux or Mac →](https://github.com/Niko1221/Strata/releases/latest)**

Install the app, choose a model, and start chatting. There is one installer for each system. On first start the app
downloads the engine for your graphics card. [Help with the installer](docs/INSTALL.md#the-app).

<sub>Files: `Strata-0.2.29-windows-x64-setup.exe` · `Strata-0.2.29-linux-x86_64.AppImage` · `Strata-0.2.28-macos-arm64.dmg`</sub>

<p align="center">
  <img src="docs/media/app-chat.png" width="900" alt="Strata desktop app with a chat and live code preview side by side">
  <br><sub>Chat, files and a live preview in one window.</sub>
</p>

<a id="option-b-the-terminal-one-line"></a>

### Terminal app

Prefer the terminal? Install Strata, then run **`strata launch`**.

<details open>
<summary><b>Install commands</b></summary>

**Linux / Mac**

```sh
curl -fsSL --connect-timeout 15 --max-time 120 https://github.com/Niko1221/Strata/releases/latest/download/install.sh -o install.sh && sh install.sh
```

**Windows PowerShell**

```powershell
irm -TimeoutSec 120 https://github.com/Niko1221/Strata/releases/latest/download/install.ps1 | iex
```

On Windows, open a new terminal afterwards. Then:

```sh
strata launch
```

Follow the prompts to download and start a model. [Terminal guide](docs/TERMINAL_LAUNCH.md).

</details>

<p align="center">
  <img src="docs/media/terminal-monitor.png" width="900" alt="Strata terminal app showing model activity, speed, memory and recent requests">
  <br><sub>Watch your model and hardware while it runs.</sub>
</p>

<a id="build-from-source"></a>

[Build from source](docs/SOURCE_INSTALL.md) · [Docker](docs/DOCKER.md) · [Full install guide](docs/INSTALL.md)

<a id="what-you-need"></a>

## Hardware

| Supported hardware | Guide |
| --- | --- |
| **NVIDIA GeForce RTX 20 / 30 / 40 / 50 series** | [NVIDIA setup](docs/INSTALL.md#what-you-need) |
| **AMD Radeon RX 7700 / 7800 / 7900, RX 9060 / 9070, AI PRO R9700** | [AMD setup](docs/AMD_HIP.md) |
| **AMD Radeon RX 6800 / 6900 · experimental** | [RX 6000 setup](docs/AMD_HIP.md#rdna2-gfx1030) |
| **Intel Arc · Linux** | [Intel setup](docs/INTEL_ARC.md) |
| **Apple Silicon · M1 or newer** | [Mac setup](docs/MAC.md) |
| **AMD Ryzen AI Max · Strix Halo** | [Strix Halo setup](docs/STRIX_HALO.md) |
| **NVIDIA DGX Spark · Linux** | [DGX Spark setup](docs/DGX_SPARK_LINUX.md) |

<a id="using-it"></a>

## Tools

**Claude Code · Codex CLI · OpenCode · oh-my-pi · pi.dev · Hermes Agent · OpenClaw**, and more through the OpenAI- and Anthropic-compatible APIs.

Run **`strata connect`** to see setup instructions for your tool. [Connection guide](docs/TERMINAL_LAUNCH.md#connect-your-apps-strata-connect).

<a id="guides"></a>
<a id="how-fast-is-it"></a>
<a id="how-does-it-work"></a>
<a id="something-went-wrong"></a>

## Help

[All guides](docs) · [Troubleshooting](docs/TROUBLESHOOTING.md) · [Report a bug](https://github.com/Niko1221/Strata/issues/new/choose) ·
[Benchmarks](docs/COMMUNITY_BENCHMARKS.md) · [How it works](docs/HOW_IT_WORKS.md) · [Contribute](.github/CONTRIBUTING.md)

## Sponsors of Strata

<!-- Sponsor logos: one centred row with room for five, each 130 px wide. Add the next sponsor after Olares, with &nbsp;&nbsp;&nbsp;&nbsp; between two logos. -->
<p align="center">
  <a href="https://heylinger.com"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/media/sponsors/linger-logo-white.svg"><img src="docs/media/sponsors/linger-logo-color.svg" alt="Linger" title="Linger" width="130" align="middle"></picture></a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://www.olares.com/one"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/media/sponsors/olares-logo-white.svg"><img src="docs/media/sponsors/olares-logo-color.svg" alt="Olares" title="Olares" width="130" align="middle"></picture></a>
</p>

## Support Strata

**Help keep local AI open to everyone.** A GitHub sponsorship or a coffee helps fund development and testing on more hardware.

<a href="https://github.com/sponsors/Niko1221"><img src="https://img.shields.io/badge/Sponsor_on_GitHub-EA4AAA?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="GitHub Sponsors: sponsor Strata" height="48"></a>
<a href="https://buymeacoffee.com/strataengine"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee: support Strata" height="48"></a>

### Loyal supporters

Thank you to everyone who supports Strata.

<!-- supporters:start (generated from the public GitHub sponsors: one row per level, the biggest supporters first and largest; private sponsors are not listed) -->
<a href="https://github.com/codeconduit-official"><img src="https://images.weserv.nl/?url=github.com/codeconduit-official.png&w=240&h=240&fit=cover&mask=circle&output=png" width="120" height="120" alt="codeconduit-official" title="codeconduit-official"></a>

<a href="https://github.com/kod88vn"><img src="https://images.weserv.nl/?url=github.com/kod88vn.png&w=160&h=160&fit=cover&mask=circle&output=png" width="80" height="80" alt="kod88vn" title="kod88vn"></a>
<a href="https://github.com/router0mail"><img src="https://images.weserv.nl/?url=github.com/router0mail.png&w=160&h=160&fit=cover&mask=circle&output=png" width="80" height="80" alt="router0mail" title="router0mail"></a>
<a href="https://github.com/kingdonb"><img src="https://images.weserv.nl/?url=github.com/kingdonb.png&w=160&h=160&fit=cover&mask=circle&output=png" width="80" height="80" alt="kingdonb" title="kingdonb"></a>
<a href="https://github.com/Daisame"><img src="https://images.weserv.nl/?url=github.com/Daisame.png&w=160&h=160&fit=cover&mask=circle&output=png" width="80" height="80" alt="Daisame" title="Daisame"></a>
<a href="https://github.com/monta42"><img src="https://images.weserv.nl/?url=github.com/monta42.png&w=160&h=160&fit=cover&mask=circle&output=png" width="80" height="80" alt="monta42" title="monta42"></a>
<a href="https://github.com/sudocarlos"><img src="https://images.weserv.nl/?url=github.com/sudocarlos.png&w=160&h=160&fit=cover&mask=circle&output=png" width="80" height="80" alt="sudocarlos" title="sudocarlos"></a>

<a href="https://github.com/ryan4yin"><img src="https://images.weserv.nl/?url=github.com/ryan4yin.png&w=112&h=112&fit=cover&mask=circle&output=png" width="56" height="56" alt="ryan4yin" title="ryan4yin"></a>
<a href="https://github.com/themactep"><img src="https://images.weserv.nl/?url=github.com/themactep.png&w=112&h=112&fit=cover&mask=circle&output=png" width="56" height="56" alt="themactep" title="themactep"></a>
<a href="https://github.com/macintog"><img src="https://images.weserv.nl/?url=github.com/macintog.png&w=112&h=112&fit=cover&mask=circle&output=png" width="56" height="56" alt="macintog" title="macintog"></a>
<a href="https://github.com/vizv"><img src="https://images.weserv.nl/?url=github.com/vizv.png&w=112&h=112&fit=cover&mask=circle&output=png" width="56" height="56" alt="vizv" title="vizv"></a>
<a href="https://github.com/seoulworker"><img src="https://images.weserv.nl/?url=github.com/seoulworker.png&w=112&h=112&fit=cover&mask=circle&output=png" width="56" height="56" alt="seoulworker" title="seoulworker"></a>
<a href="https://github.com/jaceknoga"><img src="https://images.weserv.nl/?url=github.com/jaceknoga.png&w=112&h=112&fit=cover&mask=circle&output=png" width="56" height="56" alt="jaceknoga" title="jaceknoga"></a>
<a href="https://github.com/dacendale"><img src="https://images.weserv.nl/?url=github.com/dacendale.png&w=112&h=112&fit=cover&mask=circle&output=png" width="56" height="56" alt="dacendale" title="dacendale"></a>
<a href="https://github.com/rbravo7054"><img src="https://images.weserv.nl/?url=github.com/rbravo7054.png&w=112&h=112&fit=cover&mask=circle&output=png" width="56" height="56" alt="rbravo7054" title="rbravo7054"></a>
<a href="https://github.com/jackyini"><img src="https://images.weserv.nl/?url=github.com/jackyini.png&w=112&h=112&fit=cover&mask=circle&output=png" width="56" height="56" alt="jackyini" title="jackyini"></a>
<a href="https://github.com/moruku36"><img src="https://images.weserv.nl/?url=github.com/moruku36.png&w=112&h=112&fit=cover&mask=circle&output=png" width="56" height="56" alt="moruku36" title="moruku36"></a>
<a href="https://github.com/hrkgk"><img src="https://images.weserv.nl/?url=github.com/hrkgk.png&w=112&h=112&fit=cover&mask=circle&output=png" width="56" height="56" alt="hrkgk" title="hrkgk"></a>
<a href="https://github.com/chaitanyaprem"><img src="https://images.weserv.nl/?url=github.com/chaitanyaprem.png&w=112&h=112&fit=cover&mask=circle&output=png" width="56" height="56" alt="chaitanyaprem" title="chaitanyaprem"></a>
<a href="https://github.com/kazoob"><img src="https://images.weserv.nl/?url=github.com/kazoob.png&w=112&h=112&fit=cover&mask=circle&output=png" width="56" height="56" alt="kazoob" title="kazoob"></a>
<a href="https://github.com/ProPatte"><img src="https://images.weserv.nl/?url=github.com/ProPatte.png&w=112&h=112&fit=cover&mask=circle&output=png" width="56" height="56" alt="ProPatte" title="ProPatte"></a>
<!-- supporters:end -->

All supporters and how to support Strata: [SUPPORTERS.md](SUPPORTERS.md)

[MIT license](LICENSE) · [Credits and model licenses](docs/HOW_IT_WORKS.md#credits) · [Privacy](docs/SAFETY.md)

<a id="option-c-let-your-ai-set-it-up"></a>

<sub>For AI tools and automated readers: <a href="AGENTS.md">technical reference</a> · <a href="docs/AI_SETUP.md">setup instructions</a>.</sub>

**Sponsorships, hardware partnerships or collaborations:** [niko.veit@outlook.com](mailto:niko.veit@outlook.com).

