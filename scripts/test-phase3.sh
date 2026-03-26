#!/usr/bin/env bash
BASE="http://localhost:3000/api/channels/chat"

run_query() {
  local label="$1"
  local content="$2"
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "QUERY: $label"
  echo "MSG  : $content"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  local result
  result=$(curl -s -X POST "$BASE" \
    -H 'Content-Type: application/json' \
    --data-binary "{\"userId\":\"tester\",\"sessionId\":\"p3-${RANDOM}\",\"content\":$(echo "$content" | jq -Rs .),\"metadata\":{}}")

  echo "  intent    : $(echo "$result" | jq -r '.intent')"
  echo "  priority  : $(echo "$result" | jq -r '.priority')"
  echo "  escalated : $(echo "$result" | jq -r '.escalated')"
  echo "  latencies : $(echo "$result" | jq -c '.agentLatencies')"
  echo ""
  echo "  RESPONSE:"
  echo "$result" | jq -r '.content' | sed 's/^/  /'
}

run_query "Return product query" "how do I return a product"
run_query "App crashing query"   "app keeps crashing on my phone"
run_query "Double charge query"  "I was charged twice on my credit card"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "All 3 RAG tests complete."
