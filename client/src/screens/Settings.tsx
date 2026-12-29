import { useEffect, useState } from 'react';
import { PasswordInput } from '../components/PasswordInput';
import { useTask } from '../components/useTask';
import { api, type Notice, type Phone } from '../lib/api';
import { API_BASE } from '../lib/config';
import { authClient, check } from '../lib/auth-client';
import { nameSchema, parse } from '../lib/schemas';

type Props = { user: { name: string; email: string }; redirectError: string; onSignedOut: () => void };

export function Settings({ user, redirectError, onSignedOut }: Props) {
  return (
    <div className="cols">
      <div>
        <Phones />
        <Notices />
      </div>
      <Account user={user} redirectError={redirectError} onSignedOut={onSignedOut} />
    </div>
  );
}

function Phones() {
  const [phones, setPhones] = useState<Phone[]>([]);
  const [name, setName] = useState('My iPhone');
  const [token, setToken] = useState('');
  const { busy, error, run } = useTask();
  const load = async () => setPhones(await api.phones());
  useEffect(() => { run(load); }, []);

  return (
    <section>
      <h2>iPhone</h2>
      <p className="muted">Lets a shortcut on your phone send Apple Pay taps here. It can add purchases but can't read any.</p>
      {phones.map((p) => (
        <div key={p.id} className="tx">
          <span className="grow"><b>{p.name}</b><span className="muted">{p.lastUsedAt ? `Last sent ${new Date(p.lastUsedAt).toLocaleString('en-CA', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Nothing sent yet'}</span></span>
          <button className="btn alt" disabled={busy} onClick={() => run(async () => { await api.deletePhone(p.id); await load(); })}>Disconnect</button>
        </div>
      ))}
      {token ? <TokenSteps token={token} onDone={() => setToken('')} /> : (
        <form className="inline" onSubmit={(e) => { e.preventDefault(); run(async () => { setToken((await api.addPhone(parse(nameSchema, name))).token); await load(); }); }}>
          <label>Phone name<input id="phone-name" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <button className="btn" disabled={busy}>Connect phone</button>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}

function TokenSteps({ token, onDone }: { token: string; onDone: () => void }) {
  return (
    <div className="panel">
      <p><b>Copy this now. It won't be shown again.</b></p>
      <CopyField label="Authorization header" value={`Bearer ${token}`} />
      <CopyField label="Address" value={`${location.origin}${API_BASE}/ingest/wallet`} />
      <ol>
        <li>In Shortcuts, open Automation and add Transaction (or Wallet). Select all your cards and Run Immediately.</li>
        <li>Add Format Date: Current Date, ISO 8601, with Include Time on.</li>
        <li>Add Get Contents of URL with the address above. Set the method to POST and add the Authorization header.</li>
        <li>Set the body to JSON with text fields <b>amount</b>, <b>merchant</b> and <b>card</b> from Shortcut Input, and <b>date</b> from Formatted Date.</li>
      </ol>
      <button className="btn alt" onClick={onDone}>Done</button>
    </div>
  );
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="inline">
      <label>{label}<input readOnly value={value} onFocus={(e) => e.target.select()} /></label>
      <button className="btn alt" onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true), () => undefined)}>{copied ? 'Copied' : 'Copy'}</button>
    </div>
  );
}

function Notices() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const { error, run } = useTask();
  const load = async () => setNotices(await api.notices());
  useEffect(() => { run(load); }, []);
  if (!notices.length && !error) return null;
  return (
    <section className="gap">
      <h2>Messages to check</h2>
      <p className="muted">Your phone sent these, but they couldn't be read as a purchase. Add any real ones with the + button.</p>
      {notices.map((n) => (
        <div key={n.id} className="tx">
          <span className="grow wrap">{n.text}</span>
          <button className="btn alt" onClick={() => run(async () => { await api.dismissNotice(n.id); await load(); })}>Dismiss</button>
        </div>
      ))}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}

function Account({ user, redirectError, onSignedOut }: Props) {
  const [providers, setProviders] = useState<string[]>([]);
  const [googleOffered, setGoogleOffered] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const { busy, error, run } = useTask();
  useEffect(() => {
    run(async () => {
      setGoogleOffered((await api.settings()).google);
      const accounts = await authClient.listAccounts();
      check(accounts);
      setProviders((accounts.data ?? []).map((a) => a.providerId));
    });
  }, []);
  const hasPassword = providers.includes('credential');

  return (
    <section>
      <h2>Account</h2>
      <p>{user.name}<br /><span className="muted">{user.email}</span></p>
      {(error || redirectError) && <p className="error" role="alert">{error || redirectError}</p>}
      {providers.includes('google') && <p className="muted">Google is connected.</p>}
      <div className="actions">
        {googleOffered && providers.length > 0 && !providers.includes('google') && (
          <button className="btn alt" disabled={busy} onClick={() => run(async () => check(await authClient.linkSocial({ provider: 'google', callbackURL: '/', errorCallbackURL: '/' })))}>Connect Google</button>
        )}
        <button className="btn alt" disabled={busy} onClick={() => run(async () => { check(await authClient.signOut()); onSignedOut(); })}>Sign out</button>
        <button className="btn alt" aria-expanded={deleting} onClick={() => setDeleting(!deleting)}>Delete account</button>
      </div>
      {deleting && (
        <form className="panel" onSubmit={(e) => {
          e.preventDefault();
          run(async () => { check(await authClient.deleteUser(hasPassword ? { password } : {})); onSignedOut(); });
        }}>
          <p>This permanently deletes your account and every transaction in it.</p>
          {hasPassword
            ? <label>Password<PasswordInput id="delete-password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            : <p className="muted">If you signed in more than a day ago, sign out and back in first.</p>}
          <button className="btn" disabled={busy}>Delete everything</button>
        </form>
      )}
    </section>
  );
}
