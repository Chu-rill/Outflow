import { describe, expect, it } from 'vitest';
import { categorize, merchantKey } from '../src/utils/categories.js';
import { parseCsv, parseDate } from '../src/utils/csv.js';
import { reconcile } from '../src/utils/match.js';
import { checkPassword, hashPassword } from '../src/utils/passwords.js';
import { parseWalletAmount } from '../src/utils/wallet.js';

describe('parseCsv', () => {
  it('reads a file with no header as date, description, debit, credit, balance', () => {
    const rows = parseCsv('12/20/2026,"TIM HORTONS, #1234",5.50,,900.00\n12/18/2026,PAYROLL,,800.00,1700.00');
    expect(rows).toEqual([
      { date: '2026-12-20', merchant: 'TIM HORTONS, #1234', amountCents: 550 },
      { date: '2026-12-18', merchant: 'PAYROLL', amountCents: -80000 },
    ]);
  });
  it('treats the most common sign as purchases', () => {
    const rows = parseCsv('Transaction Date,Description,Amount\n2026-12-21,Food Basics,-40.25\n2026-12-19,Netflix,-18.99\n2026-12-15,Payment received,300');
    expect(rows.map((r) => r.amountCents)).toEqual([4025, 1899, -30000]);
  });
  it('skips declined purchases', () => {
    expect(parseCsv('Date,Description,Amount,Status\n2026-12-21,A,5,Completed\n2026-12-21,B,6,Declined')).toHaveLength(1);
  });
  it('refuses a file without the needed columns', () => {
    expect(() => parseCsv('Foo,Bar\n1,2')).toThrow('needs a date');
  });
  it('rejects impossible dates', () => expect(parseDate('2026-02-31')).toBe(''));
});

describe('reconcile', () => {
  const row = { date: '2026-12-20', merchant: 'TIM HORTONS #1234', amountCents: 550 };
  it('keeps two identical purchases but skips both on a second import', () => {
    expect(reconcile([row, row], []).add).toHaveLength(2);
    const saved = [{ ...row, id: 'a', fromBank: true }, { ...row, id: 'b', fromBank: true }];
    expect(reconcile([row, row], saved)).toMatchObject({ add: [], skipped: 2 });
  });
  it('confirms a notification that posted days later instead of adding it again', () => {
    const tap = { id: 'n', date: '2026-12-18', merchant: 'Tim Hortons', amountCents: 550, fromBank: false };
    const plan = reconcile([row], [tap]);
    expect(plan.confirm.map((c) => c.id)).toEqual(['n']);
    expect(plan.add).toHaveLength(0);
  });
  it('does not match a purchase from weeks earlier', () => {
    const tap = { id: 'n', date: '2026-12-01', merchant: 'Tim Hortons', amountCents: 550, fromBank: false };
    expect(reconcile([row], [tap]).add).toHaveLength(1);
  });
});

describe('categories', () => {
  it('ignores store numbers', () => expect(merchantKey('TIM HORTONS #1234 HAMILTON')).toBe(merchantKey('Tim Hortons')));
  it('treats card payments as transfers', () => expect(categorize('Payment received, thank you', -100)).toBe('Transfer'));
});

it.each([['$5.40', 540], ['CA$1,204.10', 120410], ['5,40 $', 540], ['1.204,10 $', 120410], ['12', 1200], ['', null], ['$0.00', null]])('reads the Wallet amount %s', (text, cents) => {
  expect(parseWalletAmount(text)).toBe(cents);
});

it('accepts only the right password', async () => {
  const hash = await hashPassword('correct horse battery');
  expect(await checkPassword('correct horse battery', hash)).toBe(true);
  expect(await checkPassword('wrong', hash)).toBe(false);
  expect(await checkPassword('anything', 'cannot-sign-in')).toBe(false);
});
