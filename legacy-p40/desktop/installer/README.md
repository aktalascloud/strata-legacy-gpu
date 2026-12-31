# Windows Setup 0.2.48 r1 for Tesla P40

The installer bundles Desktop 0.2.48 (web host and Harness based on 0.2.44), the main 0.1.100 Pascal CUDA 12.9 engines, CPU vision, Control and Harness. It uses local model files. A clean installation registers the Windows sign-in entry and loads the selected model.

- Glimmer uses a 2048 MiB host KV cache and the [hybrid GGUF](../../glimmer/) and optional DFlash2 and mmproj sidecars.
- For Qwen4 choose the Swift Heretic UD-IQ4_XS pair or a GSQ-RCO IQ3_XXS pair (Swift Heretic or Tanarchy) and the official Loop T2 adapter. [Model files](../../../README.md#русский)
- Optional: the Q4_0 DFlash2 pack with Q4_0 selector and the Q8_0 projector or Swift BF16 projector. Setup verifies their SHA-256. With both files present, it starts Loop T2 with DFlash2 window 4 and CPU vision. Without the pack it uses Cyrillic MTP 2.
- Swift IQ4_XS uses its own embedded block 40 for offline draft preparation. With the DFlash2 pack, HybridSpec selects the width. STRATA_PF_FUSION_MIN_T=512 gates PF_FUSE_COMBINE_WRITE, PF_FUSE_INJECT, PF_SG_DOT and GDN_CONVL2 by prefill chunk size. For full control behavior unset all four STRATA_ switches. Larger prompts may produce different tokens.
- The profile uses 262,144 tokens, resident INT8 KV and a 200 MiB VRAM reserve. Ponytail, durable local memory and the ranked anonymous FreeLLM catalog are included.
- The DFlash2 profile enables INT8 expert down projections during prefill on P40. This changes rounding. `STRATA_I8_IQ_DOWN=0` restores the previous projection path.
- The Swift DFlash2 profile uses `STRATA_HC_Q8=1` and `STRATA_HC_Q8_WIDE=1` for decode. Set the latter to 0 to compare with ordinary Q8. [P40 measurements](../../research/qwen4-cuda-hc-wide-20261212.json)
- Windows prerequisites: NVIDIA driver, Microsoft Edge WebView2 Runtime and official Microsoft Visual C++ x64 Runtime 14.51.36247 or newer. [VC runtime](https://learn.microsoft.com/cpp/windows/latest-supported-vc-redist)

Stage with `assemble.ps1`, using the matching Desktop and Host files, verified engine manifests, redistribution notices and a fresh output directory. The Qwen4 build takes `-QwenComponentRoot`, `-QwenComponentManifestSha256`, `-QwenDraftVocab`, `-QwenVision` and `-QwenVisionSha256`. Build with `build-installer.ps1 -Qwen4` and the manifest hash from staging.

Run `Setup.exe /VERIFYONLY /D=<empty-directory>` for an extraction and component check. Validate real inference with local weights separately. The installer preserves any existing Strata startup registration.

Build the Windows shell with Cargo release, tauri/custom-protocol, target-cpu=ivybridge, +avx,+f16c,-avx2,-fma and --remap-path-prefix for the checkout and user directory. Stage in a fresh directory named `payload`. Patch 08 removes machine paths from diagnostics.

The host includes automatic project memory and local FreeLLM/swarm answer review. The installer contains no memory database or personal configuration. The Rust shell and CUDA engines are rebuilt from 0ad1f3d24. Glimmer includes AVX CPU Vision. New profiles include five FreeLLM models with sampling presets and a blank cloud prompt.
