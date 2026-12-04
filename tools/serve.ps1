# Local preview without installing anything (Windows PowerShell).
# Serves the site under /alhassan-dev/, the same path GitHub Pages uses.
#   powershell -ExecutionPolicy Bypass -File tools/serve.ps1
param([int]$Port = 8080)

$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')).TrimEnd('\') + '\'
$base = '/alhassan-dev/'
$types = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.js' = 'text/javascript; charset=utf-8'; '.svg' = 'image/svg+xml'
  '.webmanifest' = 'application/manifest+json'; '.png' = 'image/png'; '.woff2' = 'font/woff2'; '.txt' = 'text/plain; charset=utf-8'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Preview: http://localhost:$Port$base   (Ctrl+C to stop)"

try {
  while ($listener.IsListening) {
    # Wait in short steps so Ctrl+C works.
    $task = $listener.GetContextAsync()
    while (-not $task.Wait(250)) { }
    $context = $task.Result
    $response = $context.Response
    try {
      $path = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath)
      if ($path -eq '/' -or $path -eq '/alhassan-dev') {
        $response.Redirect($base)
      } else {
        $file = $null
        if ($path.StartsWith($base)) {
          $relative = $path.Substring($base.Length)
          if ($relative -eq '' -or $relative.EndsWith('/')) { $relative += 'index.html' }
          $file = [IO.Path]::GetFullPath((Join-Path $root $relative))
        }
        $type = if ($file) { $types[[IO.Path]::GetExtension($file)] }
        if ($type -and $file.StartsWith($root) -and [IO.File]::Exists($file)) {
          $bytes = [IO.File]::ReadAllBytes($file)
          $response.ContentType = $type
          $response.Headers.Add('Cache-Control', 'no-store')
          $response.ContentLength64 = $bytes.Length
          if ($context.Request.HttpMethod -ne 'HEAD') { $response.OutputStream.Write($bytes, 0, $bytes.Length) }
        } else {
          $response.StatusCode = 404
        }
      }
    } catch { Write-Warning $_.Exception.Message } finally { try { $response.Close() } catch { } }
  }
} finally { $listener.Stop() }
