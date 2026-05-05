# Optimize Media Files using FFmpeg
$mediaDir = "media"

Write-Host "Starting media optimization..."

# Optimize Videos
Write-Host "Optimizing videos..."
Get-ChildItem -Path $mediaDir -Include *.mp4,*.mov -Recurse | Where-Object { $_.Name -notmatch "_opt" } | ForEach-Object {
    $outFile = "$($_.DirectoryName)\$($_.BaseName)_opt.mp4"
    if (-not (Test-Path $outFile)) {
        Write-Host "Processing $($_.Name)..."
        # Scale down to 720p max, compress with H264
        ffmpeg -i "$($_.FullName)" -vf "scale='min(1280,iw)':-2" -c:v libx264 -crf 28 -preset fast -c:a aac -b:a 128k -y "$outFile"
    }
}

# Optimize Images
Write-Host "Optimizing images..."
Get-ChildItem -Path $mediaDir -Include *.jpg,*.jpeg,*.png,*.HEIC -Recurse | Where-Object { $_.Name -notmatch "_opt" } | ForEach-Object {
    $outFile = "$($_.DirectoryName)\$($_.BaseName)_opt.webp"
    if (-not (Test-Path $outFile)) {
        Write-Host "Processing $($_.Name)..."
        # Scale to 1920p max width, compress to WebP
        ffmpeg -i "$($_.FullName)" -vf "scale='min(1920,iw)':-2" -c:v libwebp -quality 80 -y "$outFile"
    }
}

Write-Host "Optimization complete! You can now replace the original files with the '_opt' versions in your code."
