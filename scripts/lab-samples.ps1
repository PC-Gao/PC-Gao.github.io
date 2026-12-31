param([Parameter(Mandatory)][string]$Source)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$outDir = Join-Path $PSScriptRoot '../.studio/samples'
[IO.Directory]::CreateDirectory($outDir) | Out-Null

# Explicit allowlist. Never expand the archives or use their names as output paths.
function Copy-Pair($Zip, $Folder, $Suffix, $Key) {
    foreach ($type in @('02_标签图', '03_推理图')) {
        $entry = $Zip.GetEntry("$Folder/$type$Suffix.png")
        if (!$entry) { throw "Missing $Key image" }
        $kind = if ($type.StartsWith('02')) { 'label' } else { 'result' }
        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, "$outDir/$Key-$kind.png", $true)
    }
}

$masks = [IO.Compression.ZipFile]::OpenRead((Join-Path $Source '配套数据_掩膜与体数据.zip'))
try {
    Copy-Pair $masks '二维/2D_02_正面咬合' '_透明图层' 'front'
    Copy-Pair $masks '二维/2D_01_侧面咬合' '_透明图层' 'side'
    Copy-Pair $masks '二维/2D_03_侧面张口' '_透明图层' 'open'
    # Send only the selected segmentation volume to the parent, never the server.
    $stream = $masks.GetEntry('三维/3D_02_F025/NIfTI/03_推理FDI.nii.gz').Open()
    try { $stream.CopyTo([Console]::OpenStandardOutput()) } finally { $stream.Dispose() }
} finally { $masks.Dispose() }

$dr = [IO.Compression.ZipFile]::OpenRead((Join-Path $Source 'DR_五模型_掩膜与推理记录.zip'))
try {
    Copy-Pair $dr '05_全景片轮廓_微调/01' '_透明' 'panorama'
    Copy-Pair $dr '04_DR牙齿轮廓/01' '_透明' 'outline'
    Copy-Pair $dr '03_DR牙冠牙髓_第三版/14' '_透明' 'crown'
    Copy-Pair $dr '02_DR修复种植_第三版/07' '_透明' 'region'
} finally { $dr.Dispose() }

$renders = [IO.Compression.ZipFile]::OpenRead((Join-Path $Source '原图_标签图_推理图.zip'))
try {
    Copy-Pair $renders '三维/3D_02_F025' '' 'volume'
    Copy-Pair $renders '三维/3D_01_F018' '' 'volume-b'
    Copy-Pair $renders '三维/3D_03_F027' '' 'volume-c'
} finally { $renders.Dispose() }
