const test = require('node:test');
const assert = require('node:assert/strict');
const { parse } = require('../parser.js');

const sum = (txs, kind) => txs.filter(t => t.kind === kind).reduce((s, t) => s + t.amount, 0);

test('debit statement layout with deposit, ATM/debit, and other subtraction sections', () => {
  const txs = parse([[
    'Account summary',
    'Beginning balance on August 21, 2026 $100.00',
    'Deposits and other additions',
    'Date Description Amount',
    '08/21/26 ACME CORP DES:PAYROLL ID:000000000001ABC CO 640.00',
    'ID:0000000001 PPD',
    '09/18/26 BKOFAMERICA MOBILE 09/19 1000000001 DEPOSIT *MOBILE CA 1,500.00',
    'Total deposits and other additions $2,140.00',
    'ATM and debit card subtractions',
    'Date Description Amount',
    '09/04/26 MOBILE PURCHASE 0904 ANYTOWN ANYTOWN CA -2.25',
    '09/08/26 PURCHASE 0904 T-MOBILE 800-555-0100 CA -21.00',
    'Total ATM and debit card subtractions -$23.25',
    'Other subtractions',
    'Date Description Amount',
    '08/27/26 Zelle payment to ALEX DOE Conf# abc12345x -16.00',
    '09/10/26 BROKERAGE BUY DES:INVESTMENT ID:000000000000002 CO -2,500.00',
    '09/10/26 CARD ISSUER CREDIT CRD DES:EPAY ID:0000000003 CO -1,000.00',
    'Total other subtractions -$3,516.00',
  ]], { statementType: 'debit' });

  assert.equal(txs.length, 7);
  assert.equal(sum(txs, 'income').toFixed(2), '640.00');
  assert.equal(sum(txs, 'expense').toFixed(2), '1539.25');
  assert.equal(sum(txs, 'transfer').toFixed(2), '3500.00');

  const mobile = txs.find(t => t.description.startsWith('MOBILE PURCHASE'));
  assert.equal(mobile.category, 'Other');
  assert.equal(txs.find(t => t.description.includes('T-MOBILE')).category, 'Utilities & Bills');
  const bofaDeposit = txs.find(t => t.description.startsWith('BKOFAMERICA MOBILE'));
  assert.equal(bofaDeposit.kind, 'expense');
  assert.equal(bofaDeposit.category, 'Credit Card Payment');
});
