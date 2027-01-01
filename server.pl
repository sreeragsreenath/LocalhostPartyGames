# 2026 party games: a tiny server for your own Wi-Fi. Needs only the Perl that comes with every Mac.
use strict; use warnings; use IO::Socket::INET; use IO::Select; use File::Basename;
$SIG{PIPE}='IGNORE'; $|=1;
my $dir=dirname(__FILE__).'/web'; my ($port,$srv)=(8026);
for(8026..8036){$port=$_;$srv=IO::Socket::INET->new(LocalAddr=>'0.0.0.0',LocalPort=>$_,Listen=>64,ReuseAddr=>1) and last}
die "Could not open a port: $!\n" unless $srv;
my $u=IO::Socket::INET->new(Proto=>'udp',PeerAddr=>'8.8.8.8',PeerPort=>53); my $ip=$u?$u->sockhost:'127.0.0.1';
print "\n  The party server is running. Keep this window open.\n\n  TV / laptop:  http://localhost:$port\n  Phones:       http://$ip:$port\n\n  Press Control + C to stop.\n\n";
system('open',"http://localhost:$port") if $^O eq 'darwin' && !$ENV{PARTY_TEST};
my %type=(html=>'text/html; charset=utf-8',js=>'text/javascript',webp=>'image/webp',svg=>'image/svg+xml');
my (%state,@in,%buf,%t); my $sel=IO::Select->new($srv);
sub answer{my($c,$code,$type,$b)=@_;my $d="HTTP/1.1 $code\r\nContent-Type: $type\r\nContent-Length: ".length($b)."\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n$b";$c->blocking(1);my $o=0;while($o<length $d){my $n=syswrite($c,$d,65536,$o);last unless $n;$o+=$n}}
while(1){
  for my $c($sel->can_read(2)){
    if($c==$srv){my $n=$srv->accept or next;$n->blocking(0);$sel->add($n);$buf{$n}='';$t{$n}=time;next}
    my $r=sysread($c,my $x,65536); if(!$r){$sel->remove($c);delete $buf{$c};delete $t{$c};close $c;next}
    $buf{$c}.=$x; my $b=$buf{$c}; my $e=index($b,"\r\n\r\n"); if($e<0&&length($b)<16000){next}
    my $h=$e<0?'':substr($b,0,$e); my($len)=$h=~/\r\ncontent-length:\s*(\d+)/i; $len||=0;
    if($h&&$len<2000000&&length($b)<$e+4+$len){next}
    my $body=$h?substr($b,$e+4,$len):''; my($m,$p)=$h=~m{^(\w+) ([^ ?]*)}; my($q)=$h=~/^\w+ [^ ?]*\?id=([\w-]{1,40}) /;
    my $peer=eval{$c->peerhost}||''; my $loc=$peer=~/^127\./||$peer eq (eval{$c->sockhost}||'-');
    if(!$m||$len>=2000000){answer($c,'400 Bad Request','text/plain','bad')}
    elsif($m eq 'POST'&&$p eq '/h'&&$loc){%state=();for(split /\n/,$body){my($k,$v)=split /\t/,$_,2;$state{$k}=$v if defined $v}my $o=join("\n",@in);@in=();answer($c,'200 OK','text/plain; charset=utf-8',$o)}
    elsif($m eq 'POST'&&$p eq '/p'&&$q){$body=~s/[\r\n\t]/ /g;push @in,"$q\t".substr($body,0,24000) if @in<2000;answer($c,'200 OK','application/json; charset=utf-8',$state{$q}//$state{'*'}//'{}')}
    elsif($m eq 'GET'){
      if($p eq '/ip'){answer($c,'200 OK','text/plain',"$ip:$port")}
      else{my $f=$p eq '/phone'||!$loc?'phone.html':$p eq '/'?'index.html':substr($p,1);
        if($f!~/\.\./&&$f=~/\.(\w+)$/&&$type{$1}&&open(my $fh,'<:raw',"$dir/$f")){local $/;my $z=$type{($f=~/\.(\w+)$/)[0]};answer($c,'200 OK',$z,scalar <$fh>)}else{answer($c,'404 Not Found','text/plain','not found')}}}
    else{answer($c,'403 Forbidden','text/plain','no')}
    $sel->remove($c);delete $buf{$c};delete $t{$c};close $c;
  }
  for my $c($sel->handles){next if $c==$srv;if(time-($t{$c}||0)>20){$sel->remove($c);delete $buf{$c};delete $t{$c};close $c}}
}
