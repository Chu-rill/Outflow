import { API_BASE } from "./config";

export type Card = {
  id: string;
  name: string;
  walletNames: string[];
  transactions: number;
};
export type Tx = {
  id: string;
  date: string;
  merchant: string;
  /** Positive is money out, negative is money in. */
  amountCents: number;
  /** Null means cash. */
  card: { id: string; name: string } | null;
  source: "CSV" | "NOTIFICATION" | "WALLET" | "MANUAL";
  pending: boolean;
  category: string;
  note: string | null;
};
export type TxInput = {
  amount: number;
  direction: "out" | "in";
  merchant: string;
  date: string;
  cardId: string | null;
  category: string | null;
  note: string | null;
};
export type Phone = {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
};
export type Notice = { id: string; text: string; receivedAt: string };
export type Preview = {
  count: number;
  rows: { date: string; merchant: string; amountCents: number }[];
};
export type ImportResult = {
  added: number;
  confirmed: number;
  skipped: number;
};
export type Advice = { text: string | null; updatedAt: string | null };
export type Settings = { google: boolean; inviteRequired: boolean };

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers:
        body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Could not reach the server.");
  }
  if (!res.ok) {
    const error = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      [error?.message ?? "Something went wrong on the server."]
        .flat()
        .join(" "),
    );
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const api = {
  settings: () => call<Settings>("GET", "/settings"),

  transactions: () => call<Tx[]>("GET", "/transactions"),
  addTransaction: (input: TxInput) => call<Tx>("POST", "/transactions", input),
  editTransaction: (id: string, input: Partial<TxInput>) =>
    call<Tx>("PATCH", `/transactions/${id}`, input),
  deleteTransaction: (id: string) =>
    call<void>("DELETE", `/transactions/${id}`),
  setMerchantCategory: (merchant: string, category: string) =>
    call<void>("PUT", "/categories", { merchant, category }),

  cards: () => call<Card[]>("GET", "/cards"),
  addCard: (name: string) => call<void>("POST", "/cards", { name }),
  renameCard: (id: string, name: string) =>
    call<void>("PATCH", `/cards/${id}`, { name }),
  mergeCard: (id: string, intoId: string) =>
    call<void>("POST", `/cards/${id}/merge`, { intoId }),
  deleteCard: (id: string) => call<void>("DELETE", `/cards/${id}`),

  previewImport: (csv: string, flip: boolean) =>
    call<Preview>("POST", "/imports/preview", { csv, flip }),
  import: (cardId: string, csv: string, flip: boolean) =>
    call<ImportResult>("POST", "/imports", { cardId, csv, flip }),

  phones: () => call<Phone[]>("GET", "/phones"),
  addPhone: (name: string) =>
    call<{ token: string }>("POST", "/phones", { name }),
  deletePhone: (id: string) => call<void>("DELETE", `/phones/${id}`),

  notices: () => call<Notice[]>("GET", "/notices"),
  dismissNotice: (id: string) => call<void>("DELETE", `/notices/${id}`),

  advice: (month: string) => call<Advice>("GET", `/advice/${month}`),
  saveAdvice: (month: string, text: string) =>
    call<Advice>("PUT", `/advice/${month}`, { text }),
  deleteAdvice: (month: string) => call<void>("DELETE", `/advice/${month}`),
};
