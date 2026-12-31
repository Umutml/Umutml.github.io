param([int]$Port = 8888)
$root = [IO.Path]::GetFullPath($PSScriptRoot) + '\'
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$mime = @{
  ".html"="text/html; charset=utf-8"; ".css"="text/css"; ".js"="application/javascript"
  ".png"="image/png"; ".jpg"="image/jpeg"; ".webp"="image/webp"; ".mp4"="video/mp4"
  ".svg"="image/svg+xml"; ".ico"="image/x-icon"; ".pdf"="application/pdf"; ".woff2"="font/woff2"
  ".webmanifest"="application/manifest+json"; ".txt"="text/plain"; ".xml"="application/xml"
  ".bin"="application/octet-stream"
}
$listener.Start()
Write-Host "Preview http://localhost:$Port/"
try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $req = $context.Request
    $res = $context.Response
    $stream = $null
    try {
      if ($req.HttpMethod -notin 'GET','HEAD') { $res.StatusCode = 405; continue }
      $path = [Uri]::UnescapeDataString($req.Url.AbsolutePath).TrimStart('/')
      if (!$path -or $path.EndsWith('/')) { $path += 'index.html' }
      $file = [IO.Path]::GetFullPath($root + $path)
      $ext = [IO.Path]::GetExtension($file)
      if (!$file.StartsWith($root,[StringComparison]::OrdinalIgnoreCase) -or
          $path -match '(^|[\\/])\.|:' -or !$mime.ContainsKey($ext) -or ![IO.File]::Exists($file)) {
        $res.StatusCode = 404
        $file = $root + '404.html'
        $ext = '.html'
      }
      $res.ContentType = $mime[$ext]
      $res.Headers['Cache-Control'] = 'no-cache'
      $stream = [IO.File]::OpenRead($file)
      $length = $stream.Length
      $res.Headers['Accept-Ranges'] = 'bytes'
      $range = $req.Headers['Range']
      if ($range -and $range -match '^bytes=(\d*)-(\d*)$' -and ($Matches[1] -or $Matches[2])) {
        $start = if ($Matches[1]) { [long]$Matches[1] } else { [math]::Max(0L, $length - [long]$Matches[2]) }
        $end = if ($Matches[1] -and $Matches[2]) { [math]::Min($length-1,[long]$Matches[2]) } else { $length-1 }
        if ($start -gt $end) {
          $res.StatusCode = 416
          $res.Headers['Content-Range'] = "bytes */$length"
          continue
        }
        $res.StatusCode = 206
        $res.Headers['Content-Range'] = "bytes $start-$end/$length"
        $stream.Position = $start
        $length = $end - $start + 1
      }
      $res.ContentLength64 = $length
      if ($req.HttpMethod -eq 'HEAD') { continue }
      $buffer = New-Object byte[] 65536
      while ($length -gt 0) {
        $n = $stream.Read($buffer,0,[math]::Min(65536L,$length))
        if (!$n) { break }
        $res.OutputStream.Write($buffer,0,$n)
        $length -= $n
      }
    } catch [Net.HttpListenerException] {
      # Browsers cancel the previous range when seeking.
    } catch {
      Write-Warning $_
      $res.StatusCode = 500
    } finally {
      if ($stream) { $stream.Dispose() }
      $res.Close()
    }
  }
} finally { $listener.Close() }
