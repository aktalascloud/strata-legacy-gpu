# Strata Desktop P40 Setup

The Windows x64 installer bundles Desktop, the Pascal CUDA build of the native engine, CPU Vision, Node.js, Python Control and Harness. It prepares the Swift pack from two existing IQ3_S GGUF shards. Model weights and the optional prepared Q2 MTP pack are supplied separately. The selected configuration starts locally on port 8093. Setup requires an NVIDIA driver, Microsoft Edge WebView2 Runtime and the official [Microsoft Visual C++ x64 runtime](https://learn.microsoft.com/cpp/windows/latest-supported-vc-redist) 14.51.36247 or newer. Setup checks the Microsoft signatures and copies the Vision prerequisites from System32 during installation.

Setup r5 ships engine 0.1.63 and Desktop patches 01–08. The Swift profile uses PLE `mmap`, a 2048-token conversation-cache threshold and a 200 MiB VRAM reserve. [Patch archive](../../patches/)

Choose an empty installation directory. An existing startup entry stays in place, so disable older Strata startup entries before switching to this installation.

Use the release Desktop executable and its matching Host build. Stage the official Node, Control and Harness components with `assemble.ps1`. Pass absolute artifact and notice paths, their recorded hashes, and a fresh `-Stage` directory. Build that directory with `build-installer.ps1 -Stage <directory> -IntegritySha256 <hash> -Nsis <makensis.exe> -Output <Setup.exe> -PrivatePrefix <path-prefixes>`. Keep the distribution notices and MPL source archive together with the payload.

Run `Setup.exe /VERIFYONLY /D=<empty-directory>` to test extraction without an autostart entry or model. The process checks component hashes and runs engine, Control, Node and Harness version or help commands. A `-Qualification` build only supports this mode. Validate real startup and inference separately.

For the Qwen4 installer, also pass `-QwenComponentRoot`, `-QwenComponentManifestSha256` and `-QwenDraftVocab` to `assemble.ps1`, then pass `-Qwen4` to `build-installer.ps1`. Build the Qwen4 component with `legacy-p40/build.ps1 -Geometry q4_lite`. The vocabulary file contains 51,205 little-endian token IDs. The Qwen4 Control patch must be present in the staged `app/control/serve/qwen4_kind.py`.

The Qwen4 installer asks for the two local Tanarchy GSQ-RCO IQ3_XXS GGUF shards and the official `Qwen4-35B-A3B-Loop.safetensors`. Setup prepares the selected model locally and saves a 262,144-token profile with resident INT8 KV, Loop T2, Cyrillic MTP at `--spec 2` and 200 MiB of VRAM reserve. The Windows logon entry starts Desktop, which restores this profile from its saved configuration. The package carries the engine and the vocabulary IDs. The GGUF shards and Loop adapter come from the selected folder.
