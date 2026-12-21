param($root = (Resolve-Path "$PSScriptRoot/../..").Path, $ai = $PSScriptRoot)
New-Item -ItemType Directory -Force "$ai/req", "$ai/ans" | Out-Null
$l = New-Object Net.HttpListener; $l.Prefixes.Add('http://localhost:8123/'); $l.Start()
$types = @{'.html'='text/html; charset=utf-8';'.css'='text/css; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.png'='image/png'}
$files = '/index.html','/chat.html','/style.css','/app.js','/data.js','/en.js','/art.js','/account.js','/zh.js','/ja.js'
$born = @{}
New-Item -ItemType Directory -Force "$ai/chat/req", "$ai/chat/ans" | Out-Null
function Send-Json($c, $code, $bytes) { $c.Response.StatusCode = $code; $c.Response.ContentType = 'application/json; charset=utf-8'; $c.Response.OutputStream.Write($bytes, 0, $bytes.Length) }
function Get-Utf8($s) { [Text.Encoding]::UTF8.GetBytes($s) }
# 가입·로그인과 추천 기록은 이제 Supabase 에 저장해요(account.js, supabase.sql). 이 서버는 파일과 AI 추천 연결만 맡아요.
while ($true) {
  $c = $l.GetContext()
  try {
    $r = $c.Request; $p = $r.Url.AbsolutePath; if ($p -eq '/') { $p = '/index.html' }
    $c.Response.Headers.Add('Cache-Control', 'no-store')
    if ($p -eq '/api/recommend' -and $r.HttpMethod -eq 'POST') {
      if ($r.Headers['Origin'] -ne 'http://localhost:8123' -or $r.ContentLength64 -gt 20000 -or $r.ContentLength64 -lt 2) { Send-Json $c 400 (Get-Utf8 '{"error":"bad request"}') }
      else {
        $m = New-Object IO.MemoryStream; $r.InputStream.CopyTo($m)
        $id = (Get-Date -Format 'HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0, 6)
        [IO.File]::WriteAllBytes("$ai/req/$id.tmp", $m.ToArray()); [IO.File]::Move("$ai/req/$id.tmp", "$ai/req/$id.json")
        $born[$id] = Get-Date
        Send-Json $c 200 (Get-Utf8 ('{"id":"' + $id + '"}'))
      }
    }
    elseif ($p -eq '/api/chat' -and $r.HttpMethod -eq 'POST') {
      # 차 추천 도우미(챗봇): 질문을 chat/req 에 적고, 답은 chat/ans 에서 가져감
      if ($r.Headers['Origin'] -ne 'http://localhost:8123' -or $r.ContentLength64 -gt 20000 -or $r.ContentLength64 -lt 2) { Send-Json $c 400 (Get-Utf8 '{"error":"bad request"}') }
      else {
        $m = New-Object IO.MemoryStream; $r.InputStream.CopyTo($m)
        $id = 'c' + (Get-Date -Format 'HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0, 6)
        [IO.File]::WriteAllBytes("$ai/chat/req/$id.tmp", $m.ToArray()); [IO.File]::Move("$ai/chat/req/$id.tmp", "$ai/chat/req/$id.json")
        Send-Json $c 200 (Get-Utf8 ('{"id":"' + $id + '"}'))
      }
    }
    elseif ($p -match '^/api/chat/(c[0-9]{6}-[0-9a-f]{6})$') {
      $f = "$ai/chat/ans/$($Matches[1]).json"
      if (Test-Path $f) { Send-Json $c 200 ([IO.File]::ReadAllBytes($f)) } else { Send-Json $c 202 (Get-Utf8 '{"wait":true}') }
    }
    elseif ($p -match '^/api/result/([0-9]{6}-[0-9a-f]{6})$') {
      $id = $Matches[1]; $f = "$ai/ans/$id.json"
      if (Test-Path $f) {
        if ($born[$id]) { [IO.File]::AppendAllText("$ai/log.txt", "$id " + [math]::Round(((Get-Item $f).LastWriteTime - $born[$id]).TotalSeconds, 1) + "s`n"); $born.Remove($id) }
        Send-Json $c 200 ([IO.File]::ReadAllBytes($f))
      } else { Send-Json $c 202 (Get-Utf8 '{"wait":true}') }
    }
    elseif ($files -contains $p -or $p -match '^/cards/[a-z]+-[a-z]+\.png$') {
      $b = [IO.File]::ReadAllBytes($root + $p); $c.Response.ContentType = $types[[IO.Path]::GetExtension($p)]; $c.Response.OutputStream.Write($b, 0, $b.Length)
    } else { $c.Response.StatusCode = 404 }
  } catch { [IO.File]::AppendAllText("$ai/error.txt", "$(Get-Date -Format s) $p $_`n"); try { $c.Response.StatusCode = 500 } catch {} }
  try { $c.Response.Close() } catch {}
}
