export const CATEGORIES = [
  "Groceries",
  "Eating out",
  "Transport",
  "Shopping",
  "Bills",
  "Subscriptions",
  "Fun",
  "Other",
  "Income",
  "Transfer",
] as const;
export type Category = (typeof CATEGORIES)[number];

// The first match wins. Transfers are left out of spending, so paying the Neo card from TD is not counted twice.
const RULES: [Category, RegExp][] = [
  [
    "Transfer",
    /payment.*(thank|received)|neo financial|credit card p|card payment|tfr-|transfer (to|from)/i,
  ],
  [
    "Income",
    /payroll|direct deposit|interest (paid|earned)|cashback|gst|refund cra/i,
  ],
  [
    "Subscriptions",
    /spotify|netflix|icloud|apple\.com|youtube|disney|prime video|openai|claude|github/i,
  ],
  [
    "Groceries",
    /fresco|no frills|food basics|walmart|loblaws|metro|sobeys|costco|grocer|fortinos/i,
  ],
  [
    "Eating out",
    /tim horton|mcdonald|starbucks|uber ?eats|doordash|skip|pizza|popeyes|subway|restaurant|cafe|shawarma/i,
  ],
  ["Transport", /presto|uber|lyft|esso|shell|petro|go transit|hsr|parking/i],
  [
    "Bills",
    /rent\b|freedom|rogers|bell\b|fido|koodo|hydro|insurance|internet|monthly.*fee/i,
  ],
  [
    "Shopping",
    /amazon|winners|best buy|dollarama|canadian tire|ikea|h&m|nike|shoppers/i,
  ],
  ["Fun", /cineplex|steam|playstation|bowling|ticketmaster|lcbo/i],
];

/** "TIM HORTONS #1234 HAMILTON" and "Tim Hortons" should share a category. */
export function merchantKey(name: string) {
  const key = name
    .toLowerCase()
    .replace(/[#*]?\d{3,}.*/, "")
    .trim();
  return key || name.toLowerCase().trim();
}

export function categorize(name: string, amountCents: number): Category {
  const rule = RULES.find(([, pattern]) => pattern.test(name));
  if (rule) return rule[0];
  return amountCents < 0 ? "Income" : "Other";
}
