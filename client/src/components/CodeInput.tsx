import { OTPInput, REGEXP_ONLY_DIGITS, type SlotProps } from 'input-otp';
import { forwardRef } from 'react';

type Props = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  /** Runs once all six digits are in, typed, pasted or filled in from the email by the phone. */
  onComplete?: (code: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  'aria-describedby'?: string;
};

/**
 * A six-digit code, shown as two groups of three boxes. It is one real input underneath (from input-otp, the library
 * shadcn/ui's code field uses), so pasting, the phone's "From Mail" suggestion, password managers and screen readers
 * all treat it as a single field.
 */
export const CodeInput = forwardRef<HTMLInputElement, Props>(function CodeInput({ onComplete, invalid, ...props }, ref) {
  return (
    <OTPInput
      ref={ref}
      {...props}
      maxLength={6}
      pattern={REGEXP_ONLY_DIGITS}
      inputMode="numeric"
      autoComplete="one-time-code"
      aria-invalid={invalid || undefined}
      // A pasted "482 913" or "Your code is 482913" still fills the boxes.
      pasteTransformer={(text) => text.replace(/\D/g, '').slice(0, 6)}
      onComplete={onComplete}
      containerClassName={`otp${invalid ? ' invalid' : ''}`}
      render={({ slots }) => (
        <>
          <div className="otp-group">{slots.slice(0, 3).map((slot, i) => <Slot key={i} {...slot} />)}</div>
          <div className="otp-sep" aria-hidden="true" />
          <div className="otp-group">{slots.slice(3).map((slot, i) => <Slot key={i} {...slot} />)}</div>
        </>
      )}
    />
  );
});

function Slot({ char, isActive, hasFakeCaret }: SlotProps) {
  return (
    <div className={`otp-slot num${isActive ? ' active' : ''}${char ? ' filled' : ''}`}>
      {char}
      {hasFakeCaret && <div className="otp-caret" />}
    </div>
  );
}
