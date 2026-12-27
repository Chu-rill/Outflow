/**
 * The email that carries a one-time code. Email clients ignore most modern CSS, so this is built the old way: tables,
 * inline styles, web-safe fallbacks behind Red Hat, and no images (many clients block them), and the code as one run of text so it copies cleanly, so it reads the same in
 * Gmail, Apple Mail and Outlook. Colours follow DESIGN.md: Ledger Navy band, ink on white, magenta used once.
 */

export type CodePurpose = 'sign-in' | 'email-verification' | 'forget-password' | 'change-email';

type Wording = { subject: string; preheader: string; heading: string; intro: string; after: string };

const WORDING: Record<CodePurpose, Wording> = {
  'email-verification': {
    subject: 'Your Outflow code',
    preheader: 'Confirm your email to finish setting up Outflow.',
    heading: 'Confirm your email',
    intro: 'Enter this code in Outflow to confirm this is your address and finish setting up your account.',
    after: 'Once it’s confirmed, you’ll go straight to your spending.',
  },
  'forget-password': {
    subject: 'Reset your Outflow password',
    preheader: 'Use this code to choose a new password.',
    heading: 'Reset your password',
    intro: 'Someone asked to reset the password for this Outflow account. Enter this code to choose a new one.',
    after: 'Setting a new password signs you out on your other devices.',
  },
  'sign-in': {
    subject: 'Your Outflow sign-in code',
    preheader: 'Use this code to sign in.',
    heading: 'Sign in to Outflow',
    intro: 'Enter this code in Outflow to sign in.',
    after: '',
  },
  'change-email': {
    subject: 'Confirm your new email for Outflow',
    preheader: 'Confirm the new address for your Outflow account.',
    heading: 'Confirm your new email',
    intro: 'Enter this code in Outflow to move your account to this address.',
    after: 'Until you do, your account keeps using the old one.',
  },
};

export type CodeEmail = { subject: string; html: string; text: string };

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const NAVY = '#0b1f4b';
const INK = '#14213d';
const MUTED = '#5b6478';
const LINE = '#e3e7ef';
const HOT = '#c80d53';
const PAGE = '#f3f5f9';
const DISPLAY = "'Red Hat Display', 'Segoe UI', Helvetica, Arial, sans-serif";
const TEXT = "'Red Hat Text', 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";

/**
 * Builds the code email. `site` is the app's address (BETTER_AUTH_URL), shown as text so people can check where to
 * type the code; it's deliberately not a button, since code emails with links are what phishing imitates.
 */
export function codeEmail(input: { code: string; purpose: CodePurpose; email: string; minutes: number; site: string }): CodeEmail {
  const w = WORDING[input.purpose];
  const code = escape(input.code);
  const email = escape(input.email);
  const host = escape(new URL(input.site).host);
  const year = new Date().getFullYear();


  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${escape(w.subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@700&family=Red+Hat+Text:wght@400;600&display=swap" rel="stylesheet">
<style>
  @media (max-width: 520px) {
    .card { padding: 28px 22px !important; }
    .head { padding: 20px 22px !important; }
    .foot { padding: 0 22px 24px !important; }
    .code { font-size: 30px !important; letter-spacing: 9px !important; padding: 12px 12px 12px 21px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${PAGE};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escape(w.preheader)} Your code is ${code}.&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${PAGE}">
  <tr><td align="center" style="padding:32px 12px">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px">

      <tr><td class="head" style="background:${NAVY};border-radius:16px 16px 0 0;padding:22px 32px">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
          <td style="font-family:${DISPLAY};font-size:22px;font-weight:700;color:#ffffff;letter-spacing:-0.2px">Outflow</td>
          <td align="right" style="font-family:${TEXT};font-size:13px;color:#cfdaf8">Account security</td>
        </tr></table>
      </td></tr>

      <tr><td class="card" style="background:#ffffff;padding:36px 32px 30px;border-left:1px solid ${LINE};border-right:1px solid ${LINE}">
        <h1 style="margin:0 0 12px;font-family:${DISPLAY};font-size:26px;line-height:1.2;font-weight:700;color:${INK}">${escape(w.heading)}</h1>
        <p style="margin:0 0 26px;font-family:${TEXT};font-size:16px;line-height:1.55;color:${INK}">${escape(w.intro)}</p>

        <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto">
          <tr><td class="code" style="padding:14px 18px 14px 30px;border:1px solid ${LINE};border-radius:12px;background:${PAGE};font-family:${MONO};font-size:34px;line-height:1;font-weight:700;letter-spacing:12px;color:${INK};text-align:center">${code}</td></tr>
        </table>
        <p style="margin:14px 0 0;text-align:center;font-family:${TEXT};font-size:14px;color:${MUTED}">
          Works for <strong style="color:${HOT};font-weight:600">${input.minutes} minutes</strong> · type it at <strong style="color:${INK};font-weight:600">${host}</strong>
        </p>

        ${w.after ? `<p style="margin:28px 0 0;font-family:${TEXT};font-size:15px;line-height:1.55;color:${INK}">${escape(w.after)}</p>` : ''}

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:28px">
          <tr><td style="border-top:1px solid ${LINE};padding-top:20px">
            <p style="margin:0 0 8px;font-family:${TEXT};font-size:14px;font-weight:600;color:${INK}">Didn’t ask for this?</p>
            <p style="margin:0;font-family:${TEXT};font-size:14px;line-height:1.55;color:${MUTED}">You can ignore this email: nothing changes without the code. Outflow will never ask you for it by email, text or phone, so don’t share it with anyone.</p>
          </td></tr>
        </table>
      </td></tr>

      <tr><td class="foot" style="background:#ffffff;border:1px solid ${LINE};border-top:0;border-radius:0 0 16px 16px;padding:0 32px 26px">
        <p style="margin:0;font-family:${TEXT};font-size:12px;line-height:1.6;color:${MUTED}">Sent to ${email} because this address was used on Outflow, a private spending tracker. It's an automatic email; replies aren't read.</p>
      </td></tr>

      <tr><td align="center" style="padding:18px 0 0;font-family:${TEXT};font-size:12px;color:${MUTED}">© ${year} Outflow · ${host}</td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = [
    w.heading,
    '',
    w.intro,
    '',
    `    ${input.code}`,
    '',
    `It works for ${input.minutes} minutes. Type it at ${new URL(input.site).host}.`,
    ...(w.after ? ['', w.after] : []),
    '',
    'Didn’t ask for this? You can ignore this email: nothing changes without the code. Outflow will never ask you for it by email, text or phone, so don’t share it with anyone.',
    '',
    `Sent to ${input.email} by Outflow. Replies aren't read.`,
  ].join('\n');

  return { subject: w.subject, html, text };
}
