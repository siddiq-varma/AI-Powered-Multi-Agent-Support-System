#!/usr/bin/env bash
set -e

BASE="http://localhost:3000/api/channels/chat"
SESSION="phase2-test-$$"

run_test() {
  local label="$1"
  local content="$2"
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "TEST: $label"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  local result
  result=$(curl -s -X POST "$BASE" \
    -H 'Content-Type: application/json' \
    -d "{\"userId\":\"tester\",\"sessionId\":\"${SESSION}-${BASH_LINENO[0]}\",\"content\":\"$content\",\"metadata\":{}}")
  echo "$result" | python3 -c "
import sys, json
d = json.load(sys.stdin)
print(f'  intent   : {d.get(\"intent\")}')
print(f'  priority : {d.get(\"priority\")}')
print(f'  escalated: {d.get(\"escalated\")}')
print(f'  tools    : {d.get(\"toolsUsed\")}')
print(f'  latencies: {d.get(\"agentLatencies\")}')
print()
print('  RESPONSE:')
print('  ' + d.get('content','(empty)').replace('\n', '\n  '))
"
}

run_test "1 - Order tracking (high priority)" \
  "Where is my order #45? It's been 6 days and I haven't received anything."

run_test "2 - Refund request" \
  "I want a refund for my last purchase. The product was completely broken."

run_test "3 - Technical issue" \
  "I can't log into my account. It keeps saying invalid password but I just reset it."

run_test "4 - Escalation" \
  "I need to speak to a human right now. This is unacceptable."

run_test "5 - General inquiry (low priority)" \
  "What are your store hours?"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "All 5 tests complete."
