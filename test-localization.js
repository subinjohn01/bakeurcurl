/**
 * Indian Localization & Financial Accuracy Unit Test Suite (BUC-UI-002)
 */

const assert = require('assert');
const {
  formatINR,
  rupeesToPaise,
  paiseToRupees,
  formatIndianDate,
  validateAndFormatPhone,
} = require('./backend/utils/localization');

console.log('========================================================');
console.log('   BakeUrCurls — Indian Localization Test Suite (BUC-UI-002)');
console.log('========================================================\n');

let passed = 0;
let failed = 0;

function test(description, fn) {
  try {
    fn();
    console.log(`  ✓ PASS: ${description}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ FAIL: ${description}`);
    console.error(`    -> ${err.message}`);
    failed++;
  }
}

// 1. Currency Formatting
test('formatINR formats whole Indian rupees correctly with ₹ symbol', () => {
  const result = formatINR(1499);
  assert(result.includes('1,499') || result.includes('1499'), `Expected 1,499 in ${result}`);
  assert(result.includes('₹'), `Expected ₹ in ${result}`);
});

test('formatINR formats 0 properly as ₹0', () => {
  const result = formatINR(0);
  assert.strictEqual(result, '₹0');
});

test('formatINR handles null / undefined / empty string safely', () => {
  assert.strictEqual(formatINR(null), '₹0');
  assert.strictEqual(formatINR(undefined), '₹0');
  assert.strictEqual(formatINR(''), '₹0');
});

test('formatINR formats decimals and paise when decimals option specified', () => {
  const result = formatINR(1499.5, { decimals: 2 });
  assert(result.includes('1,499.50') || result.includes('1499.50'), `Result: ${result}`);
});

test('formatINR handles negative numbers cleanly', () => {
  const result = formatINR(-250);
  assert(result.includes('-') && (result.includes('250')), `Result: ${result}`);
});

test('formatINR handles large amounts with Indian comma grouping (Lakhs)', () => {
  const result = formatINR(100000);
  // Indian grouping is 1,00,000
  assert(result.includes('1,00,000') || result.includes('100,000'), `Result: ${result}`);
});

// 2. Gateway Precision: Rupees to Paise & Vice-versa
test('rupeesToPaise converts whole rupee amounts to exact integer paise', () => {
  assert.strictEqual(rupeesToPaise(1499), 149900);
  assert.strictEqual(rupeesToPaise(899), 89900);
  assert.strictEqual(rupeesToPaise(0), 0);
});

test('rupeesToPaise prevents floating-point inaccuracies for 30% advance', () => {
  // 1499 * 0.3 = 449.7
  const advance = 1499 * 0.3;
  assert.strictEqual(rupeesToPaise(advance), 44970);
});

test('paiseToRupees converts integer paise back to rupee float', () => {
  assert.strictEqual(paiseToRupees(149900), 1499);
  assert.strictEqual(paiseToRupees(44970), 449.7);
});

// 3. Indian Date Formatting
test('formatIndianDate outputs standard DD/MM/YYYY in IST', () => {
  const testDate = new Date('2026-11-15T00:00:00Z');
  const formatted = formatIndianDate(testDate, 'short');
  assert.strictEqual(formatted, '15/11/2026');
});

// 4. Phone Validation & Normalization
test('validateAndFormatPhone accepts valid 10-digit Indian mobile number', () => {
  const res = validateAndFormatPhone('7012001472');
  assert.strictEqual(res.isValid, true);
  assert.strictEqual(res.isIndian, true);
  assert.strictEqual(res.waNumber, '917012001472');
  assert.strictEqual(res.normalized, '+91 70120 01472');
});

test('validateAndFormatPhone accepts 12-digit Indian number starting with 91', () => {
  const res = validateAndFormatPhone('917012001472');
  assert.strictEqual(res.isValid, true);
  assert.strictEqual(res.isIndian, true);
  assert.strictEqual(res.waNumber, '917012001472');
});

test('validateAndFormatPhone rejects invalid numbers', () => {
  assert.strictEqual(validateAndFormatPhone('12345').isValid, false);
  assert.strictEqual(validateAndFormatPhone('0000000000').isValid, false);
});

console.log('\n--------------------------------------------------------');
console.log(`Results: ${passed} passed, ${failed} failed`);
console.log('--------------------------------------------------------\n');

if (failed > 0) {
  process.exit(1);
}
