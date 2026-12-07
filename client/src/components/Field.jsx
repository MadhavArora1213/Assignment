import { useId } from 'react';

/**
 * Label + control + helper/error, enforcing the interaction checklist:
 * label above input, helper below with stable height, error replaces
 * helper, aria wiring (describedby + invalid). Controls keep a constant
 * 1px border in every state — no focus geometry shift.
 */
function FieldShell({ id, label, hint, error, required, children }) {
  const helperId = `helper-${id}`;
  const describedBy = error || hint ? helperId : undefined;

  return (
    <div className="field" data-invalid={Boolean(error)}>
      <label className="field__label" htmlFor={id}>
        {label} {required ? <small>Required</small> : null}
      </label>
      {children}
      <p id={helperId} className={`field__helper ${error ? 'field__helper--error' : ''}`.trim()}>
        {error ?? hint ?? ''}
      </p>
    </div>
  );
}

export function TextField({ label, hint, error, required = false, ...input }) {
  const id = useId();
  const helperId = error || hint ? `helper-${id}` : undefined;

  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required}>
      <input
        id={id}
        className="input"
        aria-describedby={helperId}
        aria-invalid={Boolean(error)}
        required={required}
        {...input}
      />
    </FieldShell>
  );
}

export function SelectField({ label, hint, error, required = false, options, ...select }) {
  const id = useId();
  const helperId = error || hint ? `helper-${id}` : undefined;

  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required}>
      <select
        id={id}
        className="select"
        aria-describedby={helperId}
        aria-invalid={Boolean(error)}
        required={required}
        {...select}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function TextareaField({ label, hint, error, required = false, rows = 5, ...textarea }) {
  const id = useId();
  const helperId = error || hint ? `helper-${id}` : undefined;

  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required}>
      <textarea
        id={id}
        className="textarea"
        rows={rows}
        aria-describedby={helperId}
        aria-invalid={Boolean(error)}
        required={required}
        {...textarea}
      />
    </FieldShell>
  );
}
