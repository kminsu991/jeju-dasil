param($root = (Resolve-Path "$PSScriptRoot/../..").Path, $ai = $PSScriptRoot)
New-Item -ItemType Directory -Force "$ai/req", "$ai/ans" | Out-Null
$l = New-Object Net.HttpListener; $l.Prefixes.Add('http://localhost:8123/'); $l.Start()
$types = @{'.html'='text/html; charset=utf-8';'.css'='text/css; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.png'='image/png'}
$files = '/index.html','/chat.html','/style.css','/app.js','/data.js','/en.js','/art.js','/account.js'
$born = @{}
New-Item -ItemType Directory -Force "$ai/chat/req", "$ai/chat/ans" | Out-Null
function Send-Json($c, $code, $bytes) { $c.Response.StatusCode = $code; $c.Response.ContentType = 'application/json; charset=utf-8'; $c.Response.OutputStream.Write($bytes, 0, $bytes.Length) }
function Get-Utf8($s) { [Text.Encoding]::UTF8.GetBytes($s) }
# ---------- 가입·로그인 (시험 중) ----------
# 가입자: users.json (아이디, 솔트, PBKDF2-SHA256 해시만. 비밀번호 원문은 어디에도 저장하지 않아요)
# 기록: records.json (로그인한 사람의 추천 결과와 정한 코스). 로그인 상태는 서버 메모리에만 있고, 서버를 끄면 모두 로그아웃돼요.
$O = 'http://localhost:8123'; $users = "$ai/users.json"; $recs = "$ai/records.json"; $sess = @{}; $fails = @{}; $ITER = 200000
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
function Get-RandomBytes($n) { $b = New-Object byte[] $n; $rng.GetBytes($b); return ,$b }
function Read-Body($r, $max = 4000) {
  if ($r.Headers['Origin'] -ne $O -or $r.ContentLength64 -gt $max -or $r.ContentLength64 -lt 2) { return $null }
  $sr = New-Object IO.StreamReader($r.InputStream, [Text.Encoding]::UTF8); try { return ($sr.ReadToEnd() | ConvertFrom-Json) } catch { return $null }
}
function Read-List($f, $key) { if (Test-Path $f) { return @(([IO.File]::ReadAllText($f, [Text.Encoding]::UTF8) | ConvertFrom-Json).$key | Where-Object { $_ }) }; return @() }
function Write-List($f, $key, $list) {
  $j = ConvertTo-Json -InputObject @{ $key = @($list) } -Depth 6
  [IO.File]::WriteAllText("$f.tmp", $j, (New-Object Text.UTF8Encoding $false)); Move-Item -Force -LiteralPath "$f.tmp" $f
}
function Get-PwHash($pw, $salt, $iter) {
  $k = New-Object Security.Cryptography.Rfc2898DeriveBytes($pw, $salt, $iter, [Security.Cryptography.HashAlgorithmName]::SHA256)
  try { return ,$k.GetBytes(32) } finally { $k.Dispose() }
}
function Test-SameBytes($a, $b) { if ($a.Length -ne $b.Length) { return $false }; $d = 0; for ($i = 0; $i -lt $a.Length; $i++) { $d = $d -bor ($a[$i] -bxor $b[$i]) }; return $d -eq 0 }
function Get-Me($c) { $k = $c.Request.Cookies['jd_sid']; if ($k -and $sess[$k.Value] -and $sess[$k.Value].exp -gt (Get-Date)) { return $sess[$k.Value].id }; return $null }
function Start-Login($c, $id) {
  $t = ([BitConverter]::ToString((Get-RandomBytes 32)) -replace '-', '').ToLower()
  $sess[$t] = @{ id = $id; exp = (Get-Date).AddHours(2) }
  $c.Response.AppendHeader('Set-Cookie', "jd_sid=$t; Path=/; HttpOnly; SameSite=Strict; Max-Age=7200")
  Send-Json $c 200 (Get-Utf8 (ConvertTo-Json -InputObject @{ id = $id } -Compress))
}
function Send-Error($c, $code, $text) { Send-Json $c $code (Get-Utf8 (ConvertTo-Json -InputObject @{ error = $text } -Compress)) }
# 추천 기록: 값을 하나씩 검사해서 정해진 모양으로만 저장해요. 틀린 값이 있으면 'bad' 를 던져요.
function Get-Str($v, $max) { if ($null -eq $v -or "$v" -eq '') { return $null }; if ($v -is [string] -and $v.Length -le $max) { return $v }; throw 'bad' }
function New-Record($b, $me) {
  if (-not $b -or @('chat', 'today') -notcontains $b.from -or @('ai', 'rule') -notcontains $b.by) { throw 'bad' }
  $cd = $b.conditions; $extra = @($cd.extra | Where-Object { $null -ne $_ } | ForEach-Object { Get-Str $_ 30 })
  if ($extra.Count -gt 8) { throw 'bad' }
  $pl = @($b.places | Where-Object { $null -ne $_ }); if ($pl.Count -lt 1 -or $pl.Count -gt 3) { throw 'bad' }
  $places = @($pl | ForEach-Object {
    $o = [int]$_.order; $hid = Get-Str $_.id 40
    if ($o -lt 1 -or $o -gt 3 -or -not $hid -or $hid -cnotmatch '^[a-z0-9-]+$') { throw 'bad' }
    $nm = Get-Str $_.name 40; if (-not $nm) { throw 'bad' }
    [pscustomobject]@{ order = $o; id = $hid; name = $nm; reason = (Get-Str $_.reason 200) }
  })
  $rid = 'r' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0, 6)
  return [pscustomobject]@{
    id = $rid; user = $me; at = (Get-Date -Format 's'); from = $b.from; by = $b.by
    conditions = [pscustomobject]@{ move = (Get-Str $cd.move 30); time = (Get-Str $cd.time 30); who = (Get-Str $cd.who 30); area = (Get-Str $cd.area 30); extra = $extra }
    places = $places; memo = (Get-Str $b.memo 300); chosen = $false
  }
}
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
    elseif ($p -eq '/api/me') { Send-Json $c 200 (Get-Utf8 (ConvertTo-Json -InputObject @{ id = (Get-Me $c) } -Compress)) }
    elseif ($p -eq '/api/signup' -and $r.HttpMethod -eq 'POST') {
      $b = Read-Body $r; $id = "$($b.id)".Trim().ToLower(); $pw = "$($b.pw)"
      if (-not $b) { Send-Error $c 400 'bad' }
      elseif ($id -cnotmatch '^[a-z0-9_]{4,20}$') { Send-Error $c 400 'id_rule' }
      elseif ($pw.Length -lt 8 -or $pw.Length -gt 64) { Send-Error $c 400 'pw_rule' }
      else {
        $list = @(Read-List $users 'users')
        if ($list | Where-Object { $_.id -eq $id }) { Send-Error $c 409 'id_taken' }
        else {
          $salt = Get-RandomBytes 16; $h = Get-PwHash $pw $salt $ITER
          $list += [pscustomobject]@{ id = $id; algo = 'PBKDF2-SHA256'; iter = $ITER; salt = [Convert]::ToBase64String($salt); hash = [Convert]::ToBase64String($h); made = (Get-Date -Format 's') }
          Write-List $users 'users' $list; Start-Login $c $id
        }
      }
    }
    elseif ($p -eq '/api/login' -and $r.HttpMethod -eq 'POST') {
      $b = Read-Body $r; $id = "$($b.id)".Trim().ToLower(); $pw = "$($b.pw)"; $f = $fails[$id]
      if (-not $b) { Send-Error $c 400 'bad' }
      elseif ($f -and $f.until -gt (Get-Date)) { Send-Error $c 429 'locked' }
      else {
        $u = @(Read-List $users 'users' | Where-Object { $_.id -eq $id })[0]
        if ($u) { $ok = Test-SameBytes (Get-PwHash $pw ([Convert]::FromBase64String($u.salt)) ([int]$u.iter)) ([Convert]::FromBase64String($u.hash)) }
        else { $null = Get-PwHash $pw (Get-RandomBytes 16) $ITER; $ok = $false } # 없는 아이디도 같은 시간이 걸리게
        if ($ok) { $fails.Remove($id); Start-Login $c $id }
        else {
          $n = 1 + [int]$f.n; $fails[$id] = if ($n -ge 5) { @{ n = 0; until = (Get-Date).AddMinutes(1) } } else { @{ n = $n; until = (Get-Date) } }
          Send-Error $c 401 'wrong'
        }
      }
    }
    elseif ($p -eq '/api/logout' -and $r.HttpMethod -eq 'POST') {
      $k = $r.Cookies['jd_sid']; if ($k) { $sess.Remove($k.Value) }
      $c.Response.AppendHeader('Set-Cookie', 'jd_sid=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'); Send-Json $c 200 (Get-Utf8 '{"ok":true}')
    }
    elseif ($p -match '^/api/records(/(r[0-9]{8}-[0-9]{6}-[0-9a-f]{6})(/chosen)?)?$') {
      # 추천 기록: 로그인한 사람의 기록만 보고, 만들고, 지워요. 주인은 언제나 로그인 쿠키로 정해요.
      $me = Get-Me $c; $rid = $Matches[2]; $chosen = [bool]$Matches[3]; $m = $r.HttpMethod
      if (-not $me) { Send-Error $c 401 'need_login' }
      elseif ($m -ne 'GET' -and $r.Headers['Origin'] -ne $O) { Send-Error $c 400 'bad' }
      elseif (-not $rid -and $m -eq 'GET') {
        $mine = @(Read-List $recs 'records' | Where-Object { $_.user -eq $me } | Select-Object -Property * -ExcludeProperty user); [array]::Reverse($mine)
        Send-Json $c 200 (Get-Utf8 (ConvertTo-Json -InputObject @{ records = @($mine) } -Depth 6 -Compress))
      }
      elseif (-not $rid -and $m -eq 'POST') {
        try { $rec = New-Record (Read-Body $r 8000) $me } catch { $rec = $null }
        if (-not $rec) { Send-Error $c 400 'bad' }
        else {
          $all = @(Read-List $recs 'records'); $mine = @($all | Where-Object { $_.user -eq $me })
          if ($mine.Count -ge 100) { $old = $mine[0].id; $all = @($all | Where-Object { $_.id -ne $old }) } # 한 사람에 100개까지
          Write-List $recs 'records' (@($all) + $rec); Send-Json $c 200 (Get-Utf8 ('{"id":"' + $rec.id + '"}'))
        }
      }
      else {
        $all = @(Read-List $recs 'records'); $one = @($all | Where-Object { $_.id -eq $rid -and $_.user -eq $me })[0]
        if (-not $one) { Send-Error $c 404 'not_found' } # 남의 기록도 '없음'으로 답해요
        elseif ($m -eq 'GET' -and -not $chosen) { Send-Json $c 200 (Get-Utf8 (ConvertTo-Json -InputObject ($one | Select-Object -Property * -ExcludeProperty user) -Depth 6 -Compress)) }
        elseif ($m -eq 'POST' -and $chosen) { $one.chosen = $true; Write-List $recs 'records' $all; Send-Json $c 200 (Get-Utf8 '{"ok":true}') }
        elseif ($m -eq 'DELETE' -and -not $chosen) { Write-List $recs 'records' @($all | Where-Object { $_.id -ne $rid }); Send-Json $c 200 (Get-Utf8 '{"ok":true}') }
        else { Send-Error $c 400 'bad' }
      }
    }
    elseif ($files -contains $p -or $p -match '^/cards/[a-z]+-[a-z]+\.png$') {
      $b = [IO.File]::ReadAllBytes($root + $p); $c.Response.ContentType = $types[[IO.Path]::GetExtension($p)]; $c.Response.OutputStream.Write($b, 0, $b.Length)
    } else { $c.Response.StatusCode = 404 }
  } catch { [IO.File]::AppendAllText("$ai/error.txt", "$(Get-Date -Format s) $p $_`n"); try { $c.Response.StatusCode = 500 } catch {} }
  try { $c.Response.Close() } catch {}
}
