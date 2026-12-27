import { useEffect, useRef, useState } from 'react';
import { api, type Advice, type Tx } from '../lib/api';
import { adviceNotes, claudeSummary } from '../lib/claude';
import type { Insights } from '../lib/insights';
import { monthName, type MonthView } from '../lib/summary';
import { InsightNote } from './InsightNote';
import { useTask } from './useTask';

type Props = { view: MonthView; all: Tx[]; insights: Insights };

/**
 * Advice from Claude without the API: copy a summary out, paste it into the Claude app, paste the reply back.
 * Nothing is sent to Claude by the app itself.
 */
export function ClaudeAdvice({ view, all, insights }: Props) {
  const [advice, setAdvice] = useState<Advice | null>(null);
  const [copied, setCopied] = useState(false);
  /** Shown when the clipboard is unavailable, so the summary can be copied by hand. */
  const [manual, setManual] = useState('');
  const [pasting, setPasting] = useState(false);
  const [draft, setDraft] = useState('');
  const { busy, error, run } = useTask();
  const box = useRef<HTMLTextAreaElement>(null);
  const month = monthName(view.month);

  useEffect(() => {
    setAdvice(null);
    setPasting(false);
    setManual('');
    run(async () => setAdvice(await api.advice(view.month)));
  }, [view.month]);

  const copy = async () => {
    const text = claudeSummary(view, all, insights);
    try {
      await navigator.clipboard.writeText(text);
      setManual('');
      setCopied(true);
      setTimeout(() => setCopied(false), 4000);
    } catch {
      setManual(text);
    }
  };
  const startPaste = () => {
    setDraft(advice?.text ?? '');
    setManual('');
    setPasting(true);
    requestAnimationFrame(() => box.current?.focus());
  };
  const save = () =>
    run(async () => {
      setAdvice(await api.saveAdvice(view.month, draft));
      setPasting(false);
    });
  const remove = () =>
    run(async () => {
      await api.deleteAdvice(view.month);
      setAdvice({ text: null, updatedAt: null });
    });

  const notes = advice?.text ? adviceNotes(advice.text, view.month) : [];
  const saved = advice?.updatedAt ? new Date(advice.updatedAt).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) : '';

  return (
    <section>
      <h2>Advice from Claude</h2>
      {notes.map((n) => <InsightNote key={n.id} insight={n} onOpen={() => {}} />)}
      {notes.length > 0 && !pasting && (
        <p className="muted advice-meta">
          Pasted from Claude on {saved}. <button type="button" className="link" onClick={startPaste}>Replace</button>{' '}
          <button type="button" className="link" disabled={busy} onClick={remove}>Remove</button>
        </p>
      )}
      {advice && !notes.length && !pasting && (
        <p className="muted">Copy a summary of {month}, paste it into a new chat in the Claude app, then paste the reply back here.</p>
      )}

      {!pasting && advice && (
        <div className="actions">
          <button type="button" className="btn" onClick={copy}>{copied ? 'Copied' : 'Copy for Claude'}</button>
          {!notes.length && <button type="button" className="btn alt" onClick={startPaste}>Paste Claude’s reply</button>}
        </div>
      )}
      <p className="muted" role="status">
        {copied && <>Copied. Paste it into a new chat in Claude. <a href="https://claude.ai/new" target="_blank" rel="noreferrer">Open Claude</a></>}
      </p>
      {manual && (
        <label className="advice-box">
          Copying didn’t work here. Select this text and copy it yourself:
          <textarea readOnly value={manual} rows={8} onFocus={(e) => e.target.select()} />
        </label>
      )}

      {pasting && (
        <form className="advice-box" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <label>
            Claude’s reply for {month}
            <textarea ref={box} rows={8} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="- Your first piece of advice…" />
          </label>
          <div className="actions">
            <button className="btn" disabled={busy || !draft.trim()}>Save advice</button>
            <button type="button" className="btn alt" onClick={() => setPasting(false)}>Cancel</button>
          </div>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
