import { describe, expect, it } from 'vitest';
import { passwordProblem } from '../src/auth/password-rules.js';

describe('passwordProblem', () => {
  it('accepts an ordinary long password', () => {
    expect(passwordProblem('correct horse battery', 'sam@example.com')).toBeNull();
  });
  it('refuses one character repeated', () => {
    expect(passwordProblem('aaaaaaaaaaaa')).toMatch(/repeated/);
  });
  it('refuses the email name inside the password, in any case', () => {
    expect(passwordProblem('MyJordanPassword1', 'jordan.lee@example.com')).toBeNull();
    expect(passwordProblem('xx-JORDAN.LEE-2026', 'jordan.lee@example.com')).toMatch(/email/);
  });
  it('ignores very short email names, which would match too much', () => {
    expect(passwordProblem('the abc of budgeting', 'abc@example.com')).toBeNull();
  });
});
