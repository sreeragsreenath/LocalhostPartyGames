# 2026 party games: a tiny server for your own Wi-Fi. Needs only the PowerShell that comes with Windows.
$ErrorActionPreference='Continue'
$dir=Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) 'web'
$srv=$null
foreach($port in 8026..8036){try{$srv=New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any,$port);$srv.Start(64);break}catch{$srv=$null}}
if(-not $srv){Write-Host 'Could not open a port.';exit 1}
$ip='127.0.0.1'
try{$u=New-Object System.Net.Sockets.UdpClient;$u.Connect('8.8.8.8',53);$ip=$u.Client.LocalEndPoint.Address.ToString();$u.Close()}catch{}
Write-Host "`n  The party server is running. Keep this window open.`n`n  TV / laptop:  http://localhost:$port`n  Phones:       http://${ip}:$port`n`n  If Windows asks about the firewall, tick both boxes and choose Allow.`n  Press Ctrl + C to stop.`n"
if(-not $env:PARTY_TEST){Start-Process "http://localhost:$port"}
$type=@{html='text/html; charset=utf-8';js='text/javascript';webp='image/webp';svg='image/svg+xml'}
$utf=New-Object System.Text.UTF8Encoding($false); $lat=[System.Text.Encoding]::GetEncoding(28591)
$state=@{}; $in=New-Object System.Collections.Generic.List[string]; $cons=New-Object System.Collections.ArrayList
function Answer($c,$code,$ty,[byte[]]$b){try{$s=$c.GetStream();$s.WriteTimeout=4000;$h=$lat.GetBytes("HTTP/1.1 $code`r`nContent-Type: $ty`r`nContent-Length: $($b.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n");$s.Write($h,0,$h.Length);if($b.Length){$s.Write($b,0,$b.Length)};$s.Flush();$c.Client.Shutdown([System.Net.Sockets.SocketShutdown]::Send)}catch{}}
$tmp=New-Object byte[] 65536
while($true){
  $did=$false
  while($srv.Pending()){$c=$srv.AcceptTcpClient();[void]$cons.Add(@{c=$c;m=(New-Object System.IO.MemoryStream);t=[DateTime]::UtcNow;done=$false});$did=$true}
  foreach($k in @($cons)){
    $c=$k.c
    try{
      if($k.done){if(([DateTime]::UtcNow-$k.t).TotalSeconds -gt 1){$c.Close();$cons.Remove($k)};continue}
      while($c.Available -gt 0){$n=$c.GetStream().Read($tmp,0,$tmp.Length);if($n -le 0){break};$k.m.Write($tmp,0,$n);$did=$true}
      if($k.m.Length -eq 0){if(([DateTime]::UtcNow-$k.t).TotalSeconds -gt 20){$c.Close();$cons.Remove($k)};continue}
      $raw=$k.m.ToArray();$txt=$lat.GetString($raw);$e=$txt.IndexOf("`r`n`r`n")
      if($e -lt 0){if($raw.Length -gt 16000 -or ([DateTime]::UtcNow-$k.t).TotalSeconds -gt 20){$c.Close();$cons.Remove($k)};continue}
      $h=$txt.Substring(0,$e);$len=0;if($h -match '(?i)\r\ncontent-length:\s*(\d{1,7})(\r|$)'){$len=[int]$Matches[1]}
      if($len -gt 2000000){$c.Close();$cons.Remove($k);continue}
      if($raw.Length -lt $e+4+$len){if(([DateTime]::UtcNow-$k.t).TotalSeconds -gt 20){$c.Close();$cons.Remove($k)};continue}
      $body=$utf.GetString($raw,$e+4,$len)
      $m='';$p='';$q='';if($h -match '^(\w+) ([^ ?]*)(\?id=([\w-]{1,40}))?'){$m=$Matches[1];$p=$Matches[2];$q=[string]$Matches[4]}
      $peer=$c.Client.RemoteEndPoint.Address.ToString();$loc=$peer.StartsWith('127.') -or $peer -eq $c.Client.LocalEndPoint.Address.ToString()
      if($m -eq 'POST' -and $p -eq '/h' -and $loc){$state=@{};foreach($l in $body.Split("`n")){$i=$l.IndexOf("`t");if($i -gt 0){$state[$l.Substring(0,$i)]=$l.Substring($i+1)}};$o=[string]::Join("`n",$in.ToArray());$in.Clear();Answer $c '200 OK' 'text/plain; charset=utf-8' $utf.GetBytes($o)}
      elseif($m -eq 'POST' -and $p -eq '/p' -and $q){$b=($body -replace '[\r\n\t]',' ');if($b.Length -gt 24000){$b=$b.Substring(0,24000)};if($in.Count -lt 2000){$in.Add("$q`t$b")};$o='{}';if($state.ContainsKey($q)){$o=$state[$q]}elseif($state.ContainsKey('*')){$o=$state['*']};Answer $c '200 OK' 'application/json; charset=utf-8' $utf.GetBytes($o)}
      elseif($m -eq 'GET' -and $p -eq '/ip'){Answer $c '200 OK' 'text/plain' $utf.GetBytes("${ip}:$port")}
      elseif($m -eq 'GET'){
        if($p -eq '/phone' -or -not $loc){$f='phone.html'}elseif($p -eq '/'){$f='index.html'}else{$f=$p.Substring(1)}
        $x=[System.IO.Path]::GetExtension($f).TrimStart('.').ToLower();$full=Join-Path $dir $f
        if(-not $f.Contains('..') -and $type.ContainsKey($x) -and (Test-Path -LiteralPath $full -PathType Leaf)){Answer $c '200 OK' $type[$x] ([System.IO.File]::ReadAllBytes($full))}else{Answer $c '404 Not Found' 'text/plain' $utf.GetBytes('not found')}}
      else{Answer $c '403 Forbidden' 'text/plain' $utf.GetBytes('no')}
      $k.done=$true;$k.t=[DateTime]::UtcNow;$did=$true
    }catch{try{$c.Close()}catch{};$cons.Remove($k)}
  }
  if(-not $did){Start-Sleep -Milliseconds 15}
}
