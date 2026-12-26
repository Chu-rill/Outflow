export type Account = 'TD' | 'NEO';
export type Tx = { id: string; account: Account; date: string; merchant: string; amountCents: number; pending: boolean; category: string };
export type Notice = { id: string; text: string; receivedAt: string };
export type Preview = { count: number; rows: { date: string; merchant: string; amountCents: number }[] };
export type ImportResult = { added: number; confirmed: number; skipped: number };

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Could not reach the server.');
  }
  if (!res.ok) {
    const error = await res.json().catch(() => null);
    throw new ApiError(res.status, [error?.message ?? 'Something went wrong on the server.'].flat().join(' '));
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

type Import = { account: Account; csv: string; flip: boolean };

export const api = {
  login: (password: string) => call<void>('POST', '/auth/login', { password }),
  logout: () => call<void>('POST', '/auth/logout'),
  transactions: () => call<Tx[]>('GET', '/transactions'),
  removePending: (id: string) => call<void>('DELETE', `/transactions/${id}`),
  setCategory: (merchant: string, category: string) => call<void>('PUT', '/categories', { merchant, category }),
  preview: (body: Import) => call<Preview>('POST', '/imports/preview', body),
  import: (body: Import) => call<ImportResult>('POST', '/imports', body),
  notices: () => call<Notice[]>('GET', '/notices'),
  dismissNotice: (id: string) => call<void>('DELETE', `/notices/${id}`),
};
