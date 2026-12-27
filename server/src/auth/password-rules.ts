/**
 * Rules on top of Better Auth's length limits (12 to 128). Returns what to fix, or null when the password is fine.
 * The client shows the same rules (client/src/lib/schemas.ts) so people see them before sending.
 */
export function passwordProblem(password: string, email?: string): string | null {
  if (/^(.)\1*$/su.test(password)) return "Use more than one repeated character in your password.";
  const name = email?.split('@')[0]?.toLowerCase() ?? '';
  if (name.length >= 4 && password.toLowerCase().includes(name)) return "Don't use your email address in your password.";
  return null;
}
