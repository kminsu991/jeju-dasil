#!/bin/bash
# 차 추천 도우미용: 아직 답하지 않은 질문을 보여 줍니다. 질문이 없으면 9분 뒤에 끝나니 다시 실행하세요.
cd "$(dirname "$0")/chat"; end=$((SECONDS+540))
while [ $SECONDS -lt $end ]; do
  [ -e ../deadline ] && [ "$(date +%s)" -ge "$(cat ../deadline)" ] && { echo "TIME IS UP: stop and report"; exit; }
  found=0; now=$(date +%s)
  for f in req/*.json; do [ -e "$f" ] || continue; i=$(basename "$f" .json); [ -e "ans/$i.json" ] && continue
    [ $((now-$(stat -c %Y "$f"))) -gt 85 ] && { rm -f "$f"; continue; }
    echo "QUESTION $i"; cat "$f"; echo; found=1; done
  [ $found = 1 ] && exit; sleep .5
done
echo "NO QUESTION YET: run me again"
