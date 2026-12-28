import { useState, type ComponentProps } from 'react';

const EYE = 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z';
const SLASH = 'M4 4l16 16';

/** A password field with an eye button that shows or hides what was typed. */
/** Takes a `ref` too, which reaches the input (React 19 passes it as a prop). */
export function PasswordInput(props: Omit<ComponentProps<'input'>, 'type'>) {
  const [shown, setShown] = useState(false);
  return (
    <span className="reveal">
      <input {...props} type={shown ? 'text' : 'password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      <button
        type="button"
        aria-label={shown ? 'Hide password' : 'Show password'}
        aria-controls={props.id}
        aria-pressed={shown}
        // Keep the keyboard up on a phone: the field stays focused while the button is tapped.
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => setShown(!shown)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={EYE} />
          {shown && <path d={SLASH} />}
        </svg>
      </button>
    </span>
  );
}
