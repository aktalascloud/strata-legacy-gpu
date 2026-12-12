# Strata Desktop · Tesla P40

[Windows x64 Setup + SHA256SUMS](https://github.com/aktalascloud/strata-legacy-gpu/releases/latest) · [Русский](#русский) · [English](#english) · [CUDA patch](legacy-p40/patches/engine/03-p40-hc-wide.patch) · [Build](legacy-p40/desktop/installer/README.md) · [Upstream](https://github.com/Niko1221/Strata/tree/7db50583baa0cb355bcb156cd51651260c771546)

**Qwen4 35B IQ3_XXS · Loop T2 · DFlash2 · 256K INT8 KV**

Windows x64 · Tesla P40 24 GiB (sm_61) · CUDA 12.9 · Ivy Bridge AVX/F16C · Engine 0.1.78

| Вход / Input tokens | Базовая скорость / Baseline | Q8 wide | Прирост / Gain |
|---|---:|---:|---:|
| 815–816 | 56.78 tok/s | 60.73 tok/s | +6.96% |
| 9,753–9,758 | 52.62 tok/s | 55.14 tok/s | +4.79% |
| **Все / Overall** | **54.67 tok/s** | **57.86 tok/s** | **+5.85%** |

[32 прогона / Raw runs](legacy-p40/research/qwen4-cuda-hc-wide-20261212.json) · [PR #8269](https://github.com/Niko1221/Strata/pull/8269#issuecomment-7646018295) · [DFlash2](legacy-p40/research/qwen4-dflash2-performance-20261212.json) · [Prefill](legacy-p40/research/qwen4-p40-int8-prefill-20261212.json) · [Document cache](legacy-p40/research/qwen4-document-prefix-20261212.json)

## Русский

В r5 CUDA-ядро читает веса Q8 блоками по 16 байт через разделяемую память. Замерена генерация до конца ответа на четырёх русских запросах без кэша. Оба режима проверены дважды в обратном порядке. Скорость рассчитана по суммарному числу выходных токенов и времени генерации. Хеши ответов и рассуждений совпали во всех 32 прогонах, включая дополнительные варианты.

Поместите оба GGUF и Loop T2 в одну папку, переименуйте PLE как указано ниже и выберите папку в Setup. Для измеренного профиля добавьте DFlash2. Без него используется кириллический MTP. Чистая установка включает автозапуск Windows. Модель скачивается отдельно.

## English

The r5 CUDA kernel stages Q8 weights in shared memory using 16-byte loads. The table measures decode through completion on four uncached Russian prompts. Both modes ran twice in opposite order. Rates use total output tokens divided by total decode time. Answer and reasoning hashes matched across all 32 runs, including the additional variants.

Put both GGUF files and Loop T2 in one folder, rename the PLE file as shown below and select the folder in Setup. Add DFlash2 for the measured profile. Without the pack, Setup uses Cyrillic MTP. A fresh install enables Windows sign-in startup. Download model weights separately.

## Установка и файлы

- **Required / Обязательно** · [GGUF 1](https://huggingface.co/tanarchy/Qwen4-35B-A3B-Uncensored-GSQ-RCO-GGUF/blob/26df5ebf9e55cadc171426085f9344b3d7e6939d/Qwen4-35B-A3B-Uncensored-GSQ-RCO-IQ3_XXS-00001-of-00002.gguf) · [GGUF 2 · PLE Q8_0](https://huggingface.co/ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF/blob/5ad37d0645bfce69cab202c1077fad1243e25bed/ngram/Qwen4-35B-A3B-ngram-Q8_0.gguf) · [Loop T2](https://huggingface.co/strata-engine/Qwen4-35B-A3B-Strata/blob/7075570aadec5c33168c9295521d032bc2b83c48/Qwen4-35B-A3B-Loop.safetensors)
- **PLE filename / Имя PLE** · `Qwen4-35B-A3B-Uncensored-GSQ-RCO-IQ3_XXS-00002-of-00002.gguf`
- **DFlash2** · [Source](https://huggingface.co/RadixArk/Qwen4-35B-A3B-Dflash2/tree/e2d573467f835d61d460885e34eb2b0fdd52f187) · [Packer](terminal/tools/dflash2_pack.py) · `--q4_0-selector` · `qwen4-35b-a3b-dflash2.q4_0-selq4.pack`
- **Vision** · [mmproj Q8_0](https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF/blob/a13293c9b6e09d4a3d767b3f5cad8e0b8491eb11/mmproj-Qwen4-35B-A3B-Q8_0.gguf) · CPU × 16
- **Profile / Профиль** · DFlash2 × 4 · confidence 0.35 · VRAM reserve 200 MiB · `STRATA_HC_Q8=1` · `STRATA_HC_Q8_WIDE=1`
- **OpenAI API** · `http://127.0.0.1:47831/v1`
- **Desktop** · RU/EN · Ponytail · [Патчи / Patches](legacy-p40/patches/README.md) · [FreeLLM / Kilo](https://github.com/Kilo-Org/kilocode/blob/main/packages/kilo-docs/pages/gateway/authentication.md#anonymous-access)
