export type Row = { date: string; merchant: string; amountCents: number };

export class CsvError extends Error {}

function splitCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field.trim()); field = ''; }
    else if (c === '\n') { row.push(field.trim()); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  row.push(field.trim());
  rows.push(row);
  return rows.filter((r) => r.some(Boolean));
}

const pad = (n: string | number) => String(n).padStart(2, '0');

function isoDate(y: string | number, m: string | number, d: string | number) {
  const iso = `${y}-${pad(m)}-${pad(d)}`;
  const parsed = new Date(`${iso}T00:00:00Z`);
  // Rejects dates such as 2026-02-31, which JavaScript would roll over.
  return !isNaN(+parsed) && parsed.toISOString().startsWith(iso) ? iso : '';
}

/** Reads 2026-12-20, 12/20/2026 (month first) and "Dec 20, 2026". */
export function parseDate(s = ''): string {
  let m = s.match(/^(\d{4})[-/](\d\d?)[-/](\d\d?)/);
  if (m) return isoDate(m[1], m[2], m[3]);
  m = s.match(/^(\d\d?)[-/](\d\d?)[-/](\d{4})/);
  if (m) return isoDate(m[3], m[1], m[2]);
  if (!/[a-z]{3}/i.test(s) || !/\d{4}/.test(s)) return '';
  const d = new Date(s);
  return isNaN(+d) ? '' : isoDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export function parseCents(s = ''): number {
  const n = parseFloat(s.replace(/[^\d.\-]/g, ''));
  if (isNaN(n)) return 0;
  const cents = Math.round(n * 100);
  return s.trim().startsWith('(') ? -Math.abs(cents) : cents;
}

/**
 * Turns a bank CSV into rows where positive is money out.
 * With no header row it assumes: date, description, debit, credit, balance.
 */
export function parseCsv(text: string): Row[] {
  const rows = splitCsv(text.replace(/^\uFEFF/, ''));
  if (!rows.length) throw new CsvError('That file is empty.');

  let col = { date: 0, name: 1, debit: 2, credit: 3, amount: -1, type: -1, status: -1 };
  if (!parseDate(rows[0][0])) {
    const header = rows.shift()!.map((h) => h.toLowerCase());
    const find = (p: RegExp) => header.findIndex((h) => p.test(h));
    col = {
      date: find(/date/),
      name: find(/desc|merchant|payee|name|detail/),
      debit: find(/^(debit|withdraw|money out)/),
      credit: find(/^(credit|deposit|money in)/),
      amount: find(/amount/),
      type: find(/type/),
      status: find(/status/),
    };
  }
  if (col.date < 0 || col.name < 0 || (col.amount < 0 && col.debit < 0)) {
    throw new CsvError('The file needs a date, a description and an amount column.');
  }

  const parsed = rows
    .filter((r) => !(col.status >= 0 && /declin|cancel|revers/i.test(r[col.status] ?? '')))
    .map((r) => ({
      date: parseDate(r[col.date]),
      merchant: (r[col.name] || 'Unknown').slice(0, 200),
      amountCents: col.amount >= 0
        ? parseCents(r[col.amount])
        : Math.abs(parseCents(r[col.debit])) - Math.abs(col.credit < 0 ? 0 : parseCents(r[col.credit])),
      type: col.type >= 0 ? (r[col.type] ?? '') : '',
    }))
    .filter((r) => r.date && r.amountCents !== 0);
  if (!parsed.length) throw new CsvError('No transactions were found in that file.');

  if (col.amount >= 0) {
    // Banks disagree on whether a purchase is + or -. Trust a debit/credit column, or else assume most rows are purchases.
    if (parsed.every((r) => /debit|credit/i.test(r.type))) {
      for (const r of parsed) r.amountCents = Math.abs(r.amountCents) * (/credit/i.test(r.type) ? -1 : 1);
    } else if (parsed.filter((r) => r.amountCents < 0).length > parsed.length / 2) {
      for (const r of parsed) r.amountCents = -r.amountCents;
    }
  }
  return parsed.map(({ date, merchant, amountCents }) => ({ date, merchant, amountCents }));
}
