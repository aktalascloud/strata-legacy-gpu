# Glimmer Open · Windows x64

[OpenUncensored BF16](https://huggingface.co/OpenUncensored/Muse-Glimmer-1.5-30B-Uncensored/tree/efcdce88c6f18667ce7e03fc3b03a910c06586ef) · [GSQ-RCO IQ3_S](https://huggingface.co/ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF/blob/910b6e20c9764098ef08b708df2e2be98a3c8394/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_S.gguf) · [DFlash2 Q4_K](https://huggingface.co/ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF/blob/910b6e20c9764098ef08b708df2e2be98a3c8394/dflash-Muse-Glimmer-1.5-30B-Q4_K.gguf) · [mmproj Q8_0](https://huggingface.co/ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF/blob/910b6e20c9764098ef08b708df2e2be98a3c8394/mmproj-Muse-Glimmer-1.5-30B-Q8_0.gguf)

**RU** · Поместите 12 исходных частей BF16 и индекс в отдельную папку. Скачайте базу IQ3_S по ссылке выше. Сборка использует 283 матрицы из BF16 и сохраняет остальные 448 тензоров GGUF. Рядом с результатом положите файлы DFlash2 и mmproj с исходными именами. Укажите эту папку в Setup.

**EN** · Use the 12 BF16 shards and their index, plus the pinned IQ3_S base. Place the DFlash2 and mmproj files beside the result with their original names. Select that folder in Setup. The converter uses only local files. No model data is distributed here.

### Offline conversion

From this directory in x64 Developer PowerShell with Python 3.11+, CMake and Ninja, prepare the conversion dependency in a fresh directory. GGML is used only by the offline converter. Inference uses Strata.

```powershell
git clone --filter=blob:none --no-checkout https://github.com/ggml-org/llama.cpp llama
git -C llama sparse-checkout set ggml cmake
git -C llama checkout 6a1e889f728c662bff50916d71152465b059c69f
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=ON -DGGML_NATIVE=OFF -DGGML_AVX=ON -DGGML_F16C=ON -DGGML_FMA=OFF -DGGML_AVX2=OFF -DGGML_BMI2=OFF -DGGML_OPENMP=OFF
cmake --build build --target ggml-base
cl.exe /LD /O2 /arch:AVX /EHsc /std:c++17 /DGGML_SHARED /I llama/ggml/include fit.cpp build/llama/ggml/src/ggml-base.lib /link /out:build/bin/fit.dll
python -B convert.py BF16 Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_S.gguf Muse-Glimmer-Open-GSQ-RCO.gguf build/bin/fit.dll
Get-FileHash Muse-Glimmer-Open-GSQ-RCO.gguf
```

The tested file is 17,548,475,904 bytes. SHA-256 on MSVC 14.44.35207 was `7c9669b08fd63c70f7a884585f80779531759b28a771047bf3825e25de3211c6`. Different compilers may round differently.

The Q4_K fit searches neighboring scale and minimum codes per 32 values and retains a block only if its reconstructed squared error falls. It covers both edited projections, gate/up, attention gates and the 23 two-bit queries. Only queries are rearranged from split halves to interleaved RoPE. The other tensors, vocabulary and template come from the reviewed base. The converter does not rerun RCO. Weight error alone cannot predict task accuracy.

### Engine

In PowerShell 7 with the x64 MSVC developer environment and CUDA 12.9, run `../build.ps1 -Geometry glimmer`. [PR 12087](https://github.com/Niko1221/Strata/pull/12087) optimizes DP4A on Pascal. Ivy Bridge uses the AVX 4×16 vision kernel. `STRATA_VISION_SIMD=scalar` selects the comparison path.

[Measurements](../research/glimmer-p40-r3.json) use the same four retrieval tasks after one warmup in each fresh engine process. The two independent runs of each build were ordered patched, stock, stock, patched. No prompt prefix reuse. All four answers per round returned the intended row, pressure, limit and difference. The times are derived from engine rates and exclude load, tokenization and API overhead.
