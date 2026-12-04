import { useId } from 'react';

/**
 * Accessible form field: a visible <label>, optional hint, and an error message that is
 * linked to the input with aria-describedby and flagged with aria-invalid, so screen
 * readers read "Email, invalid entry, Please enter a valid email address".
 *
 * Pass `as="select"` or `as="textarea"` for other controls; children become <option>s.
 */
export default function FormField({
  label,
  hint,
  error,
  as: Component = 'input',
  id: idProp,
  required,
  children,
  'aria-describedby': extraDescribedBy,
  ...inputProps
}) {
  const autoId = useId();
  const id = idProp || autoId;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId, extraDescribedBy].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`field ${error ? 'field--error' : ''}`}>
      <label htmlFor={id} className="field__label">
        {label}
        {required && <span className="field__required"> (required)</span>}
      </label>
      {hint && (
        <p id={hintId} className="field__hint">
          {hint}
        </p>
      )}
      <Component
        id={id}
        className="field__control"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        required={required}
        {...inputProps}
      >
        {children}
      </Component>
      {error && (
        <p id={errorId} className="field__error">
          <span aria-hidden="true">⚠️ </span>
          {error}
        </p>
      )}
    </div>
  );
}
