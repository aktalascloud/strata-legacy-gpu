# Strata Desktop · Tesla P40

[Windows x64 Setup + SHA256SUMS](https://github.com/aktalascloud/strata-legacy-gpu/releases/latest) · [Русский](#русский) · [English](#english) · [CUDA patch](legacy-p40/patches/engine/03-p40-hc-wide.patch) · [Build](legacy-p40/desktop/installer/README.md) · [Upstream](https://github.com/Niko1221/Strata/tree/1503ce9f3b2b175c7b1feb74c1f2dd5cf58656e2)

**Swift Qwen4 Heretic 35B IQ4_XS · Loop T2 · DFlash2 · 256K INT8 KV**

Windows x64 · Tesla P40 24 GiB (sm_61) · CUDA 12.9 · Ivy Bridge AVX/F16C · Desktop 0.2.35 · Engine 0.1.85 (main)

**Setup r2** · [Замеры / Raw data](legacy-p40/research/swift-0235-r2.json) · [Benchmark](legacy-p40/research/swift-qwen4-bench.mjs) · [13 patches](legacy-p40/patches/index.json) · [PR #8804](https://github.com/Niko1221/Strata/pull/8804)

**[Сравнение / Results](legacy-p40/research/swift-0235-quants.json)** · Swift Heretic UD-IQ4_XS [GGUF 1](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/blob/6e756eda6afacf513878395e435ba72364288f1d/Swift-Qwen4-35B-A3B-Uncensored-Heretic-UD-IQ4_XS-00001-of-00002.gguf) · [PLE 2](https://huggingface.co/OS-Software/Swift-Qwen4-35B-A3B-Uncensored-Heretic-GGUF/blob/6e756eda6afacf513878395e435ba72364288f1d/Swift-Qwen4-35B-A3B-Uncensored-Heretic-UD-IQ4_XS-00002-of-00002.gguf)

| P40 · IQ4_XS · cold | Requests | Prefill tok/s | Decode tok/s | Seconds / request |
|---|---:|---:|---:|---:|
| Control · A + E | 16 | 632.22 | 56.42 | 10.77 |
| PR #8804 switches · B + D | 16 | 638.06 | 56.35 | 10.69 |
| B + FUSE_INJECT · C | 8 | 647.42 | 57.92 | 10.48 |
| P40 r2 profile · F | 8 | 650.89 | 60.84 | 10.06 |

## Русский

Установщик без весов. Поддерживает Swift Heretic UD-IQ4_XS и прежние варианты IQ3_XXS. Выберите папку с двумя GGUF и Loop T2. Для измеренного профиля нужны также DFlash2 и BF16 mmproj. Автозапуск при входе в Windows. На P40 все 10 240 экспертов в VRAM, PLE в ОЗУ. Резерв 200 МиБ, Vision CPU ×16, бюджет 1024 токена.

Пара флагов из PR дала +0,92% префилла, совпали хеши всех 16 ответов и рассуждений. В r2 четыре операции префилла объединяются на блоках от 512 токенов. На запросах с журналами изменились все восемь текстов, числа остались верными. Длина генерации влияет на итоговое время. На 12 коротких входах, включая рассказ и код, хеши совпали с контролем. Холодный вход 259 608 токенов прошёл без OOM за 645,6 с (403,8 ток/с префилл, 45,8 генерация).

## English

No weights bundled. Select a folder containing both Swift Heretic UD-IQ4_XS shards and Loop T2. Add DFlash2 and BF16 mmproj to match these tests. Legacy IQ3_XXS profiles remain supported. Windows sign-in startup, 200 MiB reserve, CPU vision ×16 with a 1024-token image budget.

The PR pair improved prefill by 0.92% with all 16 answer and reasoning hashes unchanged. The separate r2 profile gates four fusions at 512 tokens per chunk. All eight pump outputs changed, all numeric checks passed. Fewer generated tokens also reduced elapsed time. All 12 short-input cases matched control hashes. One cold 259,608-token prompt completed in 645.6 s at 403.8 prefill and 45.8 decode tok/s, no OOM.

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

FreeLLM · INTELLECT-4, Solar Mini 4.5, Nemotron 3.5 Super VL. Для INTELLECT-4 рейтинг AA не подтверждён. INTELLECT-4 has no verified AA rank here.
