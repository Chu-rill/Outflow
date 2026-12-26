import { useState, type FormEvent } from 'react';
import { api } from '../api';

export function Login({ onDone }: { onDone: () => Promise<void> }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.login(password);
      await onDone();
    } catch (err) {
      setError((err as Error).message);
    }
  };
  return (
    <main className="login">
      <form onSubmit={submit}>
        <h1>Spending</h1>
        <input type="text" name="username" autoComplete="username" value="owner" readOnly hidden />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p role="alert">{error}</p>}
        <button className="btn">Sign in</button>
      </form>
    </main>
  );
}
