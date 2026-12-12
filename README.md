# Strata Desktop для Tesla P40

Windows x64, Pascal sm_61 и Ivy Bridge AVX/F16C. Qwen4 35B IQ3_XXS с Loop T2, окном 256K, INT8 KV в VRAM и резервом 200 МиБ. Движок 0.1.78 на CUDA 12.9. [Исходный Strata](https://github.com/Niko1221/Strata/tree/7db50583baa0cb355bcb156cd51651260c771546)

## Установка и файлы

- [Релиз Windows Setup и SHA256SUMS](https://github.com/aktalascloud/strata-legacy-gpu/releases/latest) · [Сборка](legacy-p40/desktop/installer/README.md)
- Qwen4 IQ3_XXS. [Первый GGUF](https://huggingface.co/tanarchy/Qwen4-35B-A3B-Uncensored-GSQ-RCO-GGUF/blob/26df5ebf9e55cadc171426085f9344b3d7e6939d/Qwen4-35B-A3B-Uncensored-GSQ-RCO-IQ3_XXS-00001-of-00002.gguf) · [Второй GGUF, Q8_0 PLE](https://huggingface.co/ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF/blob/5ad37d0645bfce69cab202c1077fad1243e25bed/ngram/Qwen4-35B-A3B-ngram-Q8_0.gguf) · [Loop T2](https://huggingface.co/strata-engine/Qwen4-35B-A3B-Strata/blob/7075570aadec5c33168c9295521d032bc2b83c48/Qwen4-35B-A3B-Loop.safetensors)
- Опционально. [Проектор mmproj Q8_0](https://huggingface.co/ggml-org/Qwen4-35B-A3B-GGUF/blob/a13293c9b6e09d4a3d767b3f5cad8e0b8491eb11/mmproj-Qwen4-35B-A3B-Q8_0.gguf) · [Исходные файлы DFlash2](https://huggingface.co/RadixArk/Qwen4-35B-A3B-Dflash2/tree/e2d573467f835d61d460885e34eb2b0fdd52f187) · [Сборщик DFlash2](terminal/tools/dflash2_pack.py)
- [Активные патчи](legacy-p40/patches/README.md) · [Патч Loop T2 и DFlash2](legacy-p40/patches/control/03-qwen4-loop-dflash2.patch) · [Замеры](legacy-p40/research/) · [Предыдущая документация](https://github.com/aktalascloud/strata-legacy-gpu/blob/66756171815702bbb6b04f5e793ff689537b1d3c/README.md)

Положите файлы модели и Loop-адаптер в одну папку. Назовите файл Q8_0 PLE `Qwen4-35B-A3B-Uncensored-GSQ-RCO-IQ3_XXS-00002-of-00002.gguf`. Setup использует локальные файлы и регистрирует автозапуск при чистой установке. Для DFlash2 добавьте `qwen4-35b-a3b-dflash2.q4_0-selq4.pack`, собранный с флагом `--q4_0-selector`. Без пака используется кириллический MTP. Проектор Q8_0 читается на CPU в 16 потоков.

## Замеры P40

Для Qwen4 на P40 оставлены DFlash2 с окном 4 и порогом 0,35. В двух сериях из 24 холодных запросов с полным ответом окна 3 и 5, а также пороги 0,18 и 0,55 не дали устойчивого выигрыша. [Сравнение предсказаний](legacy-p40/research/qwen4-dflash2-performance-20261212.json)

В r4 для повторных запросов через `/v1/chat/completions` передавайте документ и вопрос одним сообщением пользователя. Оставляйте документ одинаковым и меняйте последнюю строку с вопросом. Порог — 8 192 символа до вопроса, длина последней строки до 1 024 единиц UTF-16. Явный `strata_prefix` имеет приоритет. `strata_checkpoint: false` отключает автоматическую разметку.

На документе из 9,3 тыс. токенов первый вопрос занял 15,67 с. Следующие два заняли 0,45 с каждый при повторном использовании 9 284 токенов. Вся серия ускорилась в 2,9 раза. Непотоковый запрос на 167 204 токена завершился за 374,4 с. [Результаты и методика](legacy-p40/research/qwen4-document-prefix-20261212.json)

| Холодный запрос | MTP 2, ток/с | DFlash2 4, ток/с | Полный ответ MTP / DFlash2 |
|---|---:|---:|---:|
| 815–816 токенов | 54,5 | 58,4 | 5,59 / 5,35 с |
| 9753–9758 токенов | 54,2 | 55,4 | 22,69 / 22,56 с |

Четыре полных ответа и рассуждения совпали. Холодный запрос на **259 608 входных токенов** завершился без OOM. DFlash2 выдал 164 токена за 770,26 с от начала запроса. Префилл — 338,8 ток/с, генерация — 48,6 ток/с. [Исходные замеры](legacy-p40/research/qwen4-dflash2-sm61-20261211.json)

В r3 INT8 down-проекции экспертов подняли префилл с **293 до 562 ток/с** на ~770 токенах и с **480 до 623 ток/с** на ~9 360 токенах. Полное время замера с одинаковым лимитом вывода уменьшилось с **6,28 до 5,13 с** и с **25,34 до 20,85 с**. Округление изменило текст в замерах с фиксированным лимитом. Два отдельных полных ответа совпали. [A/B на P40](legacy-p40/research/qwen4-p40-int8-prefill-20261212.json)

Установленный r3 обработал потоковый запрос на **256 741 входном токене** без OOM. Префилл — **388,0 ток/с**, полный запрос — **662,28 с**. [Замер около предела окна](legacy-p40/research/qwen4-p40-int8-prefill-20261212.json)

## Рой и память

Рой работает с локальным Qwen4 или Swift. Три анонимные модели Kilo, ответившие в проверке 12 декабря 2026 года, по рейтингу Artificial Analysis. [1. Muse Ember 1.1 — 41](https://artificialanalysis.ai/models/muse-ember-1-1) · [2. Beam 1.0 Contributor — 18](https://artificialanalysis.ai/models/reflection-beam) · [3. Nemotron 3.5 Super VL — 14](https://artificialanalysis.ai/models/nemotron-3-5-super-vl) · [Условия доступа Kilo](https://github.com/Kilo-Org/kilocode/blob/main/packages/kilo-docs/pages/gateway/authentication.md#anonymous-access)

Ponytail предустановлен. Локальная память сохраняет явные правила и проверенные исправления и подбирает подходящие записи для нового чата.

## English

Windows build for Tesla P40 and Ivy Bridge. Setup uses local weights and can start the 256K Qwen4 profile at sign-in. Optional files enable DFlash2 and Q8_0 vision. Qwen4 and Swift can use the three ranked anonymous FreeLLM helpers. Ponytail and local durable memory are included.
