const BASE = 'http://localhost:3000/api/channels/chat';
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

interface TestCase {
  id: string;
  content: string;
  expect: {
    intent?: string;
    hasContent?: boolean;
    toolUsed?: string;
    escalated?: boolean;
  };
}

const TEST_CASES: TestCase[] = [
  // Order tracking
  { id: 'E01', content: 'Where is my order ORD-1001?',                  expect: { intent: 'order_tracking',   hasContent: true, toolUsed: 'get_order_status' } },
  { id: 'E02', content: 'Status of order 1007',                         expect: { intent: 'order_tracking',   hasContent: true, toolUsed: 'get_order_status' } },
  { id: 'E03', content: 'Has my order ORD-9999 shipped yet?',           expect: { intent: 'order_tracking',   hasContent: true } },
  // Refunds
  { id: 'E04', content: 'I want to return order ORD-1003',              expect: { intent: 'refund_request',   hasContent: true, toolUsed: 'create_refund_request' } },
  { id: 'E05', content: 'Refund ORD-1008 please',                       expect: { intent: 'refund_request',   hasContent: true } },
  { id: 'E06', content: 'The product was broken, I need my money back', expect: { intent: 'refund_request',   hasContent: true } },
  // Technical issues
  { id: 'E07', content: 'App crashes when I open it on iPhone',         expect: { intent: 'technical_issue',  hasContent: true, toolUsed: 'create_support_ticket' } },
  { id: 'E08', content: 'I cannot log in, password reset broken',       expect: { intent: 'technical_issue',  hasContent: true } },
  { id: 'E09', content: 'Payment keeps failing at checkout',            expect: { intent: 'technical_issue',  hasContent: true } },
  // Billing
  { id: 'E10', content: 'I was charged twice for my order',             expect: { intent: 'billing_query',    hasContent: true } },
  { id: 'E11', content: 'How do I download my invoice?',                expect: { intent: 'billing_query',    hasContent: true } },
  // Escalation
  { id: 'E12', content: 'I need to speak to a human right now',         expect: { intent: 'escalation_needed', escalated: true, hasContent: true } },
  { id: 'E13', content: 'This is unacceptable, get me a manager',       expect: { intent: 'escalation_needed', escalated: true, hasContent: true } },
  // General
  { id: 'E14', content: 'What is your return policy?',                  expect: { intent: 'general_inquiry',  hasContent: true } },
  { id: 'E15', content: 'How long does shipping take?',                 expect: { intent: 'general_inquiry',  hasContent: true } },
];

interface CheckResult {
  check: string;
  expected: string;
  actual: string;
  pass: boolean;
}

interface TestResult {
  id: string;
  content: string;
  checks: CheckResult[];
  passed: number;
  total: number;
}

async function runTest(tc: TestCase): Promise<TestResult> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: 'eval-user',
      sessionId: `eval-${tc.id}-${Date.now()}`,
      content: tc.content,
      metadata: {},
    }),
  });

  const data = await res.json();
  const checks: CheckResult[] = [];

  if (tc.expect.intent !== undefined) {
    const pass = data.intent === tc.expect.intent;
    checks.push({ check: 'intent', expected: tc.expect.intent, actual: data.intent ?? 'null', pass });
  }
  if (tc.expect.hasContent) {
    const pass = typeof data.content === 'string' && data.content.trim().length > 0;
    checks.push({ check: 'hasContent', expected: 'non-empty string', actual: pass ? `"${data.content.slice(0, 40)}…"` : String(data.content), pass });
  }
  if (tc.expect.toolUsed !== undefined) {
    const actual = data.toolsUsed?.[0] ?? 'none';
    const pass = actual === tc.expect.toolUsed;
    checks.push({ check: 'toolUsed', expected: tc.expect.toolUsed, actual, pass });
  }
  if (tc.expect.escalated !== undefined) {
    const pass = data.escalated === tc.expect.escalated;
    checks.push({ check: 'escalated', expected: String(tc.expect.escalated), actual: String(data.escalated), pass });
  }

  const passed = checks.filter(c => c.pass).length;
  return { id: tc.id, content: tc.content, checks, passed, total: checks.length };
}

async function main() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  EVAL SUITE — AI Customer Support System');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const results: TestResult[] = [];
  let totalChecks = 0;
  let totalPassed = 0;

  for (const tc of TEST_CASES) {
    process.stdout.write(`  [${tc.id}] ${tc.content.slice(0, 52).padEnd(52)} `);
    try {
      const result = await runTest(tc);
      results.push(result);
      totalPassed += result.passed;
      totalChecks += result.total;
      const allPass = result.passed === result.total;
      console.log(allPass ? `✓  ${result.passed}/${result.total}` : `✗  ${result.passed}/${result.total}`);
      if (!allPass) {
        for (const c of result.checks.filter(c => !c.pass)) {
          console.log(`       ↳ ${c.check}: expected "${c.expected}", got "${c.actual}"`);
        }
      }
    } catch (err) {
      console.log(`ERROR: ${String(err)}`);
      results.push({ id: tc.id, content: tc.content, checks: [], passed: 0, total: 1 });
      totalChecks += 1;
    }
    await sleep(1000);
  }

  const pct = Math.round((totalPassed / totalChecks) * 100);
  const passFail = pct >= 80 ? '✓ PASS' : '✗ FAIL';

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`  SCORE: ${totalPassed}/${totalChecks} checks passed (${pct}%)  ${passFail}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  process.exit(pct >= 80 ? 0 : 1);
}

main().catch(err => { console.error(err); process.exit(1); });
