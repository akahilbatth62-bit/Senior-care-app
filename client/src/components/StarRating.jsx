/** Read-only star display with a text alternative ("Rated 4.5 out of 5, 12 reviews"). */
export function StarRating({ value = 0, count }) {
  const rounded = Math.round(value);
  const text =
    count === 0
      ? 'No reviews yet'
      : `Rated ${value} out of 5${count != null ? `, ${count} reviews` : ''}`;
  return (
    <span className="stars">
      <span aria-hidden="true" className="stars__icons">
        {'★'.repeat(rounded)}
        {'☆'.repeat(5 - rounded)}
      </span>
      <span className="stars__text">{text}</span>
    </span>
  );
}

/**
 * Star picker built from real radio buttons inside a <fieldset>.
 * WHY radios? Keyboard (arrow keys) and screen readers work out of the box.
 */
export function StarInput({ value, onChange, name = 'rating', legend = 'Your rating' }) {
  return (
    <fieldset className="star-input">
      <legend>{legend}</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className={`star-input__option ${n <= value ? 'is-on' : ''}`}>
          <input
            type="radio"
            name={name}
            value={n}
            checked={value === n}
            onChange={() => onChange(n)}
            className="visually-hidden"
          />
          <span aria-hidden="true">★</span>
          <span className="visually-hidden">
            {n} star{n > 1 ? 's' : ''}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
