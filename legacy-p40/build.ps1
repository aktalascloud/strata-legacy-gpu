param(
    [string]$CudaRoot = $env:CUDA_PATH,
    [ValidateRange(1,12)][int]$Jobs = 10,
    [ValidateSet('ON','OFF')][string]$Mmq = 'ON',
    [ValidateSet('flash_next','q4_lite','glimmer')][string]$Geometry = 'flash_next',
    [string]$SourceDir = (Split-Path -Parent $PSScriptRoot),
    [string]$BuildDir
)
$ErrorActionPreference = 'Stop'
$checkout = (Resolve-Path -LiteralPath $SourceDir).Path
$source = $checkout
$newLayout = Test-Path -LiteralPath (Join-Path $checkout 'engine\CMakeLists.txt') -PathType Leaf
if ($newLayout) { $source = Join-Path $checkout 'engine' }
elseif ($Geometry -ne 'flash_next') { throw 'The Qwen4 geometry requires the current engine tree.' }
if (-not $BuildDir) {
    $name = if ($Geometry -eq 'glimmer') { 'build-p40-glimmer' } elseif ($Geometry -eq 'flash_next') { 'build-p40' } else { 'build-p40-q4-lite' }
    $BuildDir = Join-Path $checkout $name
}
$msvc = (Get-Command cl.exe -ErrorAction Stop).Source
$nvcc = Join-Path $CudaRoot 'bin\nvcc.exe'
if (-not (Test-Path -LiteralPath $nvcc -PathType Leaf)) { throw 'Set CUDA_PATH to the CUDA 12.9 toolkit.' }
if ($Geometry -eq 'glimmer') { $source = Join-Path $source 'src\glimmer' }
$arguments = @(
    '-S', $source, '-B', $BuildDir, '-G', 'Ninja', '-DCMAKE_BUILD_TYPE=Release',
    "-DCMAKE_C_COMPILER=$msvc", "-DCMAKE_CXX_COMPILER=$msvc",
    "-DCMAKE_CUDA_HOST_COMPILER=$msvc", "-DCMAKE_CUDA_COMPILER=$nvcc", "-DCUDAToolkit_ROOT=$CudaRoot",
    '-DCMAKE_CUDA_ARCHITECTURES=61', '-DCMAKE_CUDA_FLAGS=--allow-unsupported-compiler -Xcompiler=/arch:AVX',
    '-DSTRATA_ENABLE_CUDA=ON', '-DSTRATA_EXPERIMENTAL_SM60=ON', '-DSTRATA_ISA_FLOOR=avx',
    '-DSTRATA_BUILD_TESTS=OFF'
)
if ($Geometry -eq 'glimmer') { $arguments += '-DCMAKE_CXX_FLAGS_RELEASE=/O2 /DNDEBUG /arch:AVX /Oi /Gy' }
elseif ($newLayout) { $arguments += '-DSTRATA_WINDOW_MAX_T=12', "-DSTRATA_GEOMETRY=$Geometry" }
else { $arguments += "-DSTRATA_MMQ=$Mmq", '-DGGML_CCACHE=OFF' }
& cmake @arguments
if ($LASTEXITCODE) { exit $LASTEXITCODE }
if ($Geometry -eq 'glimmer') {
    # NVCC embeds input names. Compile with relative names so paths stay out of the binary.
    $absolute = [IO.Path]::GetFullPath($BuildDir)
    $relative = [IO.Path]::GetRelativePath($absolute, $source)
    $rules = Get-Content (Join-Path $absolute 'build.ninja') | ForEach-Object {
        if ($_ -match '^build .+\.cu\.obj: CUDA_COMPILER') { $_.Replace($source.Replace(':','$:'), $relative) } else { $_ }
    }
    $rules | Set-Content (Join-Path $absolute 'portable.ninja') -Encoding utf8
    & ninja -C $absolute -f portable.ninja -j $Jobs strata-glimmer
    exit $LASTEXITCODE
}
& cmake --build $BuildDir --target strata --parallel $Jobs
exit $LASTEXITCODE
