# Активные патчи / Active patches

База патча движка — upstream `7db50583`. Архив Desktop воспроизводит форк из `c7757280` с патчами в порядке номеров. The Desktop archive replays in number order onto `c7757280`. [Engine index](index.json)

- Нативный выбор папки Windows. Native Windows folder picker. [01](desktop/01-upstream-6185.patch)
- Русский интерфейс, трей, автокомпакт и FreeLLM. Russian UI, tray, automatic compaction and FreeLLM. [02](desktop/02-desktop-features.patch)
- Разбор файлов навыков. Skill file parsing. [03](desktop/03-skill-parser.patch)
- Автозагрузка Swift, LAN-помощники и медиашлюз. Swift autoload, LAN helpers and the media gateway. [04](desktop/04-swift-restart-and-providers.patch)
- Параллельный опрос CPU и GPU. Parallel Windows CPU and GPU probes. [05](desktop/05-windows-parallel-hardware.patch)
- Выключение reasoning для помощника KoboldCpp. Honor reasoning off for a KoboldCpp helper. [06](desktop/06-kobold-swarm-reasoning-off.patch)
- Проверка файлов цельной сборки движка. Verify monolithic engine files. [07](desktop/07-monolithic-engine-receipt.patch)
- Быстрая проверка отсутствия cloudflared при запуске. Faster startup when cloudflared is absent. [08](desktop/08-windows-cloudflared-preflight.patch)
- Архивные чаты хранятся до ручного удаления. Keep archived chats until manually deleted. [09](desktop/09-keep-archived-chats.patch)

Актуальные изменения Desktop сохраняются отдельными патчами по коммитам форка.

- Стабильные порты Desktop и движка, ключ хранится локально. Stable API ports and native credentials. [10](desktop/10-stable-api-endpoints.patch)
- Разбор Markdown-блоков в чате и предпросмотре. Markdown fence parsing. [11](desktop/11-upstream-9439-markdown-fences.patch) · [PR #9439](https://github.com/Niko1221/Strata/pull/9439)
- Анонимные FreeLLM с обновлением сохранённого помощника. Anonymous FreeLLM replacement for saved connections. [12](desktop/12-freellm-december-refresh.patch)
- Повторное использование документа Qwen4, длительные запросы и Super VL. Qwen4 document reuse, long requests and Super VL. [13](desktop/13-qwen4-document-prefix-and-gateway.patch)

- DP4A для KQ на Pascal sm_61. Включается через STRATA_PATTN_DP4A=1, работает на блоках префилла от 512 токенов, поддерживает Q4_0, INT8 и K8V4. Opt-in prompt attention with Q15 queries. [Патч](engine/01-sm61-prefill-dp4a.patch) · [Issue #7703](https://github.com/Niko1221/Strata/issues/7703)
- INT8-префилл для i-quant down-проекций экспертов Qwen4. Включение через `STRATA_I8_IQ_DOWN=1` вместе с `STRATA_EXPERT_I8=1`. Int8 prompt path for i-quant expert down projections. [Патч](engine/02-optional-iq-down-int8-prefill.patch) · [PR #8738](https://github.com/Niko1221/Strata/pull/8738)

- Control учитывает обе части Swift GGUF в бюджете кэша диалогов. Control counts all split GGUF files in its conversation cache budget. [PR #7579](https://github.com/Niko1221/Strata/pull/7579) · [Patch](control/01-split-gguf-cache-budget.patch)
- `qwen4_loop_mtp` разрешает Loop T2 и кириллический MTP одновременно для Qwen4 GGUF на CUDA. Окно MTP 2 сохранило четыре полных ответа и рассуждения дословно на Q4 KV. [Патч](control/02-qwen4-loop-mtp.patch)
- `qwen4_loop_dflash2` сохраняет явно заданный DFlash2 с Loop T2 на CUDA GGUF. На P40 выиграло окно 4. [Патч](control/03-qwen4-loop-dflash2.patch)

Control 0.1.78 из комплекта Desktop собран из `d0974216`. Для этого исходника применяются [MTP](control/bundled-d097/02-qwen4-loop-mtp.patch) и [DFlash2](control/bundled-d097/03-qwen4-loop-dflash2.patch).

Крупные плитки INT8 для P40 входят в upstream с [b569fd723](https://github.com/Niko1221/Strata/commit/b569fd723). STRATA_I8_PASCAL_GRID=1 включает их.

- P40 Qwen4. Ускорение генерации через 16-байтовые загрузки Q8 в shared memory. Включить STRATA_HC_Q8=1 и STRATA_HC_Q8_WIDE=1. [03](engine/03-p40-hc-wide.patch) · [PR #8269](https://github.com/Niko1221/Strata/pull/8269)

- [04](engine/04-qwen4-system-root.patch) · [#9729](https://github.com/Niko1221/Strata/pull/9729) · Кэш общей системной инструкции Qwen4 / Shared system prefix checkpoint.
- [14](desktop/14-stale-harness.patch) · [415aa2286](https://github.com/Niko1221/Strata/commit/415aa2286) · Восстановление агента при сбое обновления / Recover agent after a failed update.

- [15](desktop/15-qwen4-system-document.patch) · Qwen4. Общий документ после system / Cache the user document after a system message.
- [16](desktop/16-freellm-solar.patch) · FreeLLM. Beam заменён на Solar Mini 4.5 / Replace unavailable Beam with Solar Mini 4.5.
- [17](desktop/17-provider-context.patch) · [#9905](https://github.com/Niko1221/Strata/pull/9905). Чтение окна при обнаружении моделей / Read provider context during discovery.
