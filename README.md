# Strata Desktop · Tesla P40

[Windows x64 Setup + SHA256SUMS](https://github.com/aktalascloud/strata-legacy-gpu/releases/latest) · [Русский](#русский) · [English](#english) · [CUDA patch](legacy-p40/patches/engine/03-p40-hc-wide.patch) · [Build](legacy-p40/desktop/installer/README.md) · [Upstream](https://github.com/Niko1221/Strata/tree/1503ce9f3b2b175c7b1feb74c1f2dd5cf58656e2)

**Swift Qwen4 Heretic 35B IQ4_XS · Loop T2 · DFlash2 · 256K INT8 KV**

Windows x64 · Tesla P40 24 GiB (sm_61) · CUDA 12.9 · Ivy Bridge AVX/F16C · Desktop 0.2.35 · Engine 0.1.85 (main)

**[Сравнение / Results](legacy-p40/research/swift-0235-quants.json)** · Swift Heretic UD-IQ4_XS [GGUF 1](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/blob/6e756eda6afacf513878395e435ba72364288f1d/Swift-Qwen4-35B-A3B-Uncensored-Heretic-UD-IQ4_XS-00001-of-00002.gguf) · [PLE 2](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/blob/6e756eda6afacf513878395e435ba72364288f1d/Swift-Qwen4-35B-A3B-Uncensored-Heretic-UD-IQ4_XS-00002-of-00002.gguf)

| 256K INT8 · HybridSpec | Prefill tok/s | Decode tok/s | Prose + code tok/s | GPU experts | Tasks |
|---|---:|---:|---:|---:|---:|
| Heretic IQ3_XXS | 628.44 | 58.24 | 64.15 | 10,240 | 5/6 |
| Heretic IQ4_XS | 633.78 | 56.25 | 60.25 | 10,240 | 6/6 |
| Fable Q4_K_XL | 596.97 | 53.07 | 57.84 | 8,255 | 5/6 |

Локальный профиль IQ4_XS. Восемь запросов без кэша и одна пара длинных ответов на модель. Задачи проверяют только шесть конкретных ответов. На 259 608 входных токенах IQ4_XS дал 387,1 и 46,0 ток/с без OOM. Установщик r1 рассчитан на IQ3_XXS.

Local IQ4_XS profile. Eight uncached prompts and one long-output pair per model. The six scored tasks are a small spot check. Different answer lengths affect total time. A cold 259,608-token prompt passed at 387.1 prefill and 46.0 decode tok/s. Setup r1 still requires IQ3_XXS. IQ4_XS uses STRATA_NATIVE_DENSE_ARENA=1, STRATA_ROPE_TABLE_SKIP=1 and HybridSpec with DFlash2.

**[HybridSpec · повтор / retest](legacy-p40/research/swift-0235-repeat.json)** · [PR #10246](https://github.com/Niko1221/Strata/pull/10246)

В исходниках Swift использует адаптивное окно DFlash2. Повтор A–B–B–A на IQ3_XXS дал 63,42 и 64,19 ток/с на длинных ответах (+1,22%). Хеши ответов и рассуждений совпали. На коротких ответах разница +0,09%. В опубликованном Setup r1 пока фиксированный порог.

Swift now enables adaptive DFlash2 in source. The IQ3_XXS ABBA repeat measured 63.42 vs 64.19 tok/s on long outputs (+1.22%), with matching answer and reasoning hashes. Short outputs differed by +0.09%. The r1 installer still uses fixed confidence.

**[0.2.35 · Замеры / Benchmarks](legacy-p40/research/swift-0235-hybridspec.json)** · [0.2.32](legacy-p40/research/swift-qwen4-main-0232.json)

| P40 · Swift Qwen4 · ток/с / tok/s | INT8 | INT8 + HybridSpec | Q4_0 KV | Turbo4 prototype |
|---|---:|---:|---:|---:|
| Префилл / Prefill · 8 | 627.43 | 628.10 | 625.17 | 562.60 |
| Генерация / Decode · 8 | 58.30 | 58.68 | 56.93 | 56.50 |
| Длинные ответы / Long outputs · 6 | 60.37 | 60.55 | — | — |

Оставили INT8 и DFlash2 с порогом 0,50. На шести полных ответах по-русски с рассуждениями оба режима выдали по 48 423 токена без кэша. Хеши совпали. Разница HybridSpec в среднем +0,30%, по трём проходам от −8,8% до +8,0%. На одном входе 49 244 токена генерация снизилась с 55,64 до 54,75 ток/с. Обе экспериментальные правки исключены.

Kept INT8 and DFlash2 with confidence 0.50. Six complete Russian generations per mode yielded 48,423 tokens each including reasoning, zero cache hits and identical output hashes. HybridSpec averaged +0.30% with paired changes from −8.8% to +8.0%. One 49,244-token input gave 55.64 vs 54.75 tok/s. Neither experiment ships. Turbo4 used a local adaptation of the [Atomic runtime](https://github.com/AtomicBot-ai/atomic-llama-cpp-turboquant) with Strata's cache layout.

[12 patches](legacy-p40/patches/index.json) · [#5830](https://github.com/Niko1221/Strata/commit/dee9d8357) and [#7775](https://github.com/Niko1221/Strata/commit/b569fd723) are upstream. Desktop 0.2.35 uses the 0.1.85 version reported by the source build at `1503ce9f3`.

**Previous r7 · [40 холодных запросов и тест кэша / 40 cold runs and cache test](legacy-p40/research/swift-qwen4-20261216.json)**

DFlash2 Q4_0 · `--spec 4 --draft-conf 0.50` · BF16 mmproj CPU × 16 · 10,240 GPU experts · 200 MiB reserve.

| P40 · Swift Qwen4 | r6 engine, default grid | r7 Pascal Grid |
|---|---:|---:|
| Long prefill · tok/s | 623.25 | 633.26 |
| Decode · tok/s | 58.30 | 58.16 |
| 4 requests · s | 43.36 | 42.86 |

Холодный запрос на 259 608 токенов завершился без OOM за 654,4 с. Префилл 398,7 ток/с, генерация 49,8 ток/с.

Два повторных вопроса по документу после системного сообщения заняли в среднем 0,421 с вместо 17,985 с. Ускорение в 42,7 раза относится к повторному использованию 10 944 токенов. Вся серия с первым чтением ускорилась в 2,86 раза. Один проход на версию.

A cold 259,608-token prompt completed in 654.4 s without OOM. Prefill 398.7 tok/s, decode 49.8 tok/s.

Two follow-ups on a document after a system message averaged 0.421 s vs 17.985 s. The 42.7× speedup comes from reusing 10,944 tokens. The full three-question sequence including cold input was 2.86× faster. One sequence per version.

[Previous Swift runs](legacy-p40/research/swift-qwen4-20261214.json) · [System cache](legacy-p40/research/qwen4-system-20261214.json) · [CUDA Q8 wide](legacy-p40/research/qwen4-cuda-hc-wide-20261212.json)

## Русский

Для Swift включён STRATA_I8_PASCAL_GRID=1. Длинный префилл ускорился на 1,6%. В таблице два контрольных и три оптимизированных прохода на четырёх русских запросах без кэша. Хеши ответов и рассуждений совпали. Патч SWAR из #9875 для IQ3_XXS на P40 не ускорил генерацию и исключён.

Поместите оба GGUF и Loop T2 в одну папку, для Tanarchy переименуйте PLE как указано ниже и выберите папку в Setup. Для измеренного профиля добавьте DFlash2. Без него используется кириллический MTP. Чистая установка включает автозапуск Windows. Модель скачивается отдельно.

## English

Swift uses STRATA_I8_PASCAL_GRID=1. Long prefill improved by 1.6%. The table compares two reference and three optimized passes on four uncached Russian prompts. Answer and reasoning hashes matched. The IQ3_XXS adaptation of #9875 did not improve P40 decode and was excluded.

Put both GGUF files and Loop T2 in one folder, rename the PLE file for Tanarchy as shown below and select the folder in Setup. Add DFlash2 for the measured profile. Without the pack, Setup uses Cyrillic MTP. A fresh install enables Windows sign-in startup. Download model weights separately.

## Установка и файлы

- **[Swift Heretic](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/tree/6e756eda6afacf513878395e435ba72364288f1d)** · GSQ-RCO IQ3_XXS × 2 + mmproj BF16 + [Loop T2](https://huggingface.co/strata-engine/Qwen4-35B-A3B-Strata/blob/7075570aadec5c33168c9295521d032bc2b83c48/Qwen4-35B-A3B-Loop.safetensors). Отдельная папка, имена исходные. Use a separate folder and keep original names.
- **Tanarchy** · [GGUF 1](https://huggingface.co/tanarchy/Qwen4-35B-A3B-Uncensored-GSQ-RCO-GGUF/blob/26df5ebf9e55cadc171426085f9344b3d7e6939d/Qwen4-35B-A3B-Uncensored-GSQ-RCO-IQ3_XXS-00001-of-00002.gguf) · [GGUF 2 · PLE Q8_0](https://huggingface.co/ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF/blob/5ad37d0645bfce69cab202c1077fad1243e25bed/ngram/Qwen4-35B-A3B-ngram-Q8_0.gguf) · [Loop T2](https://huggingface.co/strata-engine/Qwen4-35B-A3B-Strata/blob/7075570aadec5c33168c9295521d032bc2b83c48/Qwen4-35B-A3B-Loop.safetensors)
- **Tanarchy PLE filename / Имя PLE Tanarchy** · `Qwen4-35B-A3B-Uncensored-GSQ-RCO-IQ3_XXS-00002-of-00002.gguf`
- **DFlash2** · [Source](https://huggingface.co/RadixArk/Qwen4-35B-A3B-Dflash2/tree/162f0a55c9d0649a91eaf7d4514df15f6c5c95c8) · [Packer](terminal/tools/dflash2_pack.py) · `--q4_0-selector` · `qwen4-35b-a3b-dflash2.q4_0-selq4.pack`
- **Vision** · [mmproj Q8_0](https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF/blob/a13293c9b6e09d4a3d767b3f5cad8e0b8491eb11/mmproj-Qwen4-35B-A3B-Q8_0.gguf) · CPU × 16
- **Profile / Профиль** · DFlash2 × 4 · confidence 0.50 (Swift), 0.35 (Tanarchy) · VRAM reserve 200 MiB · `STRATA_HC_Q8=1` · `STRATA_HC_Q8_WIDE=1`
- **OpenAI API** · `http://127.0.0.1:47831/v1`
- **Desktop** · RU/EN · Ponytail · [Патчи / Patches](legacy-p40/patches/README.md) · [FreeLLM / Kilo](https://github.com/Kilo-Org/kilocode/blob/main/packages/kilo-docs/pages/gateway/authentication.md#anonymous-access)

FreeLLM · INTELLECT-4, Solar Mini 4.5, Nemotron 3.5 Super VL. Для INTELLECT-4 рейтинг AA не подтверждён. INTELLECT-4 has no verified AA rank here.
