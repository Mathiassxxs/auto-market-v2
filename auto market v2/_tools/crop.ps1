param(
  [string]$In,
  [string]$Out,
  [int]$X,
  [int]$Y,
  [int]$W,
  [int]$H,
  [int]$Scale = 2
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Image]::FromFile($In)
$rect = New-Object System.Drawing.Rectangle $X, $Y, $W, $H
$crop = New-Object System.Drawing.Bitmap $W, $H
$g0 = [System.Drawing.Graphics]::FromImage($crop)
$g0.DrawImage($src, (New-Object System.Drawing.Rectangle 0, 0, $W, $H), $rect, [System.Drawing.GraphicsUnit]::Pixel)
$g0.Dispose()
$big = New-Object System.Drawing.Bitmap ($W * $Scale), ($H * $Scale)
$g1 = [System.Drawing.Graphics]::FromImage($big)
$g1.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$g1.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
$g1.DrawImage($crop, 0, 0, $W * $Scale, $H * $Scale)
$g1.Dispose()
$big.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
$big.Dispose(); $crop.Dispose(); $src.Dispose()
Write-Output ('cropped ' + $Out)
