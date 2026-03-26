#!/usr/bin/env bash
BASE="http://localhost:3000/api/channels/chat"

run() {
  local label="$1"
  local content="$2"
  local session="p4-${RANDOM}"
  echo ""
  echo "━━━ $label"
  local result
  result=$(curl -s -X POST "$BASE" \
    -H "Content-Type: application/json" \
    --data-binary "$(jq -n --arg c "$content" '{userId:"u1",sessionId:"'"$session"'",content:$c,metadata:{}}')")
  echo "  intent   : $(echo "$result" | jq -r '.intent // "ERROR"')"
  echo "  tool     : $(echo "$result" | jq -r '.toolsUsed[0] // "none"')"
  echo "  escalated: $(echo "$result" | jq -r '.escalated')"
  echo "  response : $(echo "$result" | jq -r '.content // .error // "null"' | head -c 300)"
}

run "1 - Order ORD-1004 (out for delivery)" "Where is my order ORD-1004?"
run "2 - Order 1003 no prefix (processing)" "Status of order 1003?"
run "3 - Refund ORD-1006 (valid)" "I want a refund for order ORD-1006"
run "4 - Refund ORD-1008 (already refunded)" "Refund my order ORD-1008"
run "5 - Refund ORD-1005 (cancelled)" "I need a refund for order ORD-1005"
run "6 - Technical issue -> ticket" "I cannot log into my account, password reset is not working"
run "7 - Escalation -> ticket" "I need to speak to a manager immediately"
run "8 - Order not found" "Where is order ORD-9999?"

echo ""
echo "━━━ DB state"
node -e "
const db = require('better-sqlite3')('./data/support.db');
console.log('Customers:', db.prepare('SELECT COUNT(*) AS n FROM customers').get().n);
console.log('Orders:   ', db.prepare('SELECT COUNT(*) AS n FROM orders').get().n);
console.log('Tickets:  ', db.prepare('SELECT COUNT(*) AS n FROM tickets').get().n);
console.log('Refunds:  ', db.prepare('SELECT COUNT(*) AS n FROM refunds').get().n);
const t = db.prepare('SELECT id, status, priority, intent FROM tickets ORDER BY created_at DESC LIMIT 3').all();
if (t.length) { console.log('Latest tickets:'); console.table(t); }
const r = db.prepare('SELECT id, order_id, amount, status FROM refunds ORDER BY created_at DESC LIMIT 3').all();
if (r.length) { console.log('Latest refunds:'); console.table(r); }
"
echo ""
echo "━━━ Done"
