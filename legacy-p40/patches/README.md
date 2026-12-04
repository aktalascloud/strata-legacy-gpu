# Активные патчи / Active patches

База патчей движка — upstream `03bb4f48`. Оба патча входят в сборку `781d7d55`. Архив Desktop воспроизводит форк из `c7757280` с патчами в порядке номеров. The Desktop archive replays in number order onto `c7757280`. [Engine index](index.json)

- Нативный выбор папки Windows. Native Windows folder picker. [01](desktop/01-upstream-6185.patch)
- Русский интерфейс, трей, автокомпакт и FreeLLM. Russian UI, tray, automatic compaction and FreeLLM. [02](desktop/02-desktop-features.patch)
- Разбор файлов навыков. Skill file parsing. [03](desktop/03-skill-parser.patch)
- Автозагрузка Swift, LAN-помощники и медиашлюз. Swift autoload, LAN helpers and the media gateway. [04](desktop/04-swift-restart-and-providers.patch)
- Параллельный опрос CPU и GPU. Parallel Windows CPU and GPU probes. [05](desktop/05-windows-parallel-hardware.patch)
- Выключение reasoning для помощника KoboldCpp. Honor reasoning off for a KoboldCpp helper. [06](desktop/06-kobold-swarm-reasoning-off.patch)
- Проверка файлов цельной сборки движка. Verify monolithic engine files. [07](desktop/07-monolithic-engine-receipt.patch)
- Быстрая проверка отсутствия cloudflared при запуске. Faster startup when cloudflared is absent. [08](desktop/08-windows-cloudflared-preflight.patch)
- Архивные чаты хранятся до ручного удаления. Keep archived chats until manually deleted. [09](desktop/09-keep-archived-chats.patch)

- DP4A для KQ на Pascal sm_61. Включается через STRATA_PATTN_DP4A=1, работает на блоках префилла от 512 токенов, поддерживает Q4_0, INT8 и K8V4. Opt-in prompt attention with Q15 queries. [Патч](engine/01-sm61-prefill-dp4a.patch) · [Issue #7703](https://github.com/Niko1221/Strata/issues/7703)

- Control учитывает обе части Swift GGUF в бюджете кэша диалогов. Control counts all split GGUF files in its conversation cache budget. [PR #7579](https://github.com/Niko1221/Strata/pull/7579) · [Patch](control/01-split-gguf-cache-budget.patch)

- INT8 на P40. При обработке 7467 входных токенов матричные операции экспертов заняли 5,09 с вместо 5,37 с. Larger INT8 expert tiles on Pascal with unchanged output bits. [Патч](engine/02-sm61-int8-expert-grid.patch)
