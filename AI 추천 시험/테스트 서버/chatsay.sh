#!/bin/bash
# 차 추천 도우미용: bash chatsay.sh 질문번호 <<'끝'  (답하는 글)  끝
cd "$(dirname "$0")/chat"; i="$1"
[[ "$i" =~ ^c[0-9]{6}-[0-9a-f]{6}$ ]] && [ -e "req/$i.json" ] || { echo "no question $i"; exit 1; }
perl -MJSON::PP -0777 -e 'my $t=<STDIN>; $t=~s/^\s+|\s+$//g; open F,">:raw",$ARGV[0] or die; print F JSON::PP->new->encode({text=>$t}); close F; rename $ARGV[0],$ARGV[1]' "ans/$i.tmp" "ans/$i.json" && echo "sent $i"
