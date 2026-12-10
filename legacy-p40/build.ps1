param(
    [string]$CudaRoot = $env:CUDA_PATH,
    [ValidateRange(1,12)][int]$Jobs = 10,
    [ValidateSet('ON','OFF')][string]$Mmq = 'ON',
    [ValidateSet('flash_next','q4_lite')][string]$Geometry = 'flash_next',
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
    $name = if ($Geometry -eq 'flash_next') { 'build-p40' } else { 'build-p40-q4-lite' }
    $BuildDir = Join-Path $checkout $name
}
$msvc = (Get-Command cl.exe -ErrorAction Stop).Source
$nvcc = Join-Path $CudaRoot 'bin\nvcc.exe'
if (-not (Test-Path -LiteralPath $nvcc -PathType Leaf)) { throw 'Set CUDA_PATH to the CUDA 12.9 toolkit.' }
$arguments = @(
    '-S', $source, '-B', $BuildDir, '-G', 'Ninja', '-DCMAKE_BUILD_TYPE=Release',
    "-DCMAKE_C_COMPILER=$msvc", "-DCMAKE_CXX_COMPILER=$msvc",
    "-DCMAKE_CUDA_HOST_COMPILER=$msvc", "-DCMAKE_CUDA_COMPILER=$nvcc", "-DCUDAToolkit_ROOT=$CudaRoot",
    '-DCMAKE_CUDA_ARCHITECTURES=61', '-DCMAKE_CUDA_FLAGS=--allow-unsupported-compiler -Xcompiler=/arch:AVX',
    '-DSTRATA_ENABLE_CUDA=ON', '-DSTRATA_EXPERIMENTAL_SM60=ON', '-DSTRATA_ISA_FLOOR=avx',
    '-DSTRATA_BUILD_TESTS=OFF'
)
if ($newLayout) { $arguments += '-DSTRATA_WINDOW_MAX_T=12', "-DSTRATA_GEOMETRY=$Geometry" }
else { $arguments += "-DSTRATA_MMQ=$Mmq", '-DGGML_CCACHE=OFF' }
& cmake @arguments
if ($LASTEXITCODE) { exit $LASTEXITCODE }
& cmake --build $BuildDir --target strata --parallel $Jobs
exit $LASTEXITCODE
