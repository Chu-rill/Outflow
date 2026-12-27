import { describe, expect, it } from 'vitest';
import { codeEmail, type CodePurpose } from '../src/auth/emails/code-email.js';

const base = { code: '482913', email: 'sam@example.com', minutes: 10, site: 'https://outflow.example.com' };

describe('codeEmail', () => {
  it.each<CodePurpose>(['email-verification', 'forget-password', 'sign-in', 'change-email'])('carries the code for %s', (purpose) => {
    const mail = codeEmail({ ...base, purpose });
    expect(mail.subject).toMatch(/Outflow/);
    expect(mail.html).toContain(`>${base.code}</td>`);
    expect(mail.text).toContain(base.code);
    expect(mail.html).toContain('10 minutes');
    expect(mail.html).toContain('outflow.example.com');
  });
  it('escapes the address it was sent to', () => {
    const mail = codeEmail({ ...base, purpose: 'email-verification', email: '"><script>x</script>@example.com' });
    expect(mail.html).not.toContain('<script>');
    expect(mail.html).toContain('&lt;script&gt;');
  });
  it('has no links or images, so nothing to imitate or block', () => {
    const { html } = codeEmail({ ...base, purpose: 'forget-password' });
    expect(html).not.toMatch(/<a\s|<img\s/);
  });
});
