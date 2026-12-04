import { checkPassword } from '../utils/password';

/**
 * Live checklist of password rules. Each rule says "met"/"not met" in words (for screen
 * readers) and uses ✓/✗ icons plus colour, so it never relies on colour alone.
 */
export default function PasswordStrength({ password, id }) {
  const { results, score } = checkPassword(password);
  const labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];

  return (
    <div className="pw-strength" id={id}>
      <p className="pw-strength__summary">
        Password strength: <strong>{labels[score]}</strong>
      </p>
      <ul className="pw-strength__list" aria-label="Password requirements">
        {results.map((r) => (
          <li key={r.id} className={r.passed ? 'is-met' : 'is-unmet'}>
            <span aria-hidden="true">{r.passed ? '✓' : '✗'}</span> {r.label}
            <span className="visually-hidden">{r.passed ? ' – met' : ' – not met yet'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
