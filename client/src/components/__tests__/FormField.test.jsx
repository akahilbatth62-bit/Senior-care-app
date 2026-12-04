import { render, screen } from '@testing-library/react';
import FormField from '../FormField';

describe('FormField accessibility', () => {
  test('connects the label, hint and error to the input', () => {
    render(
      <FormField
        label="Email address"
        hint="We never share it"
        error="Please enter a valid email"
        required
      />,
    );
    const input = screen.getByLabelText(/Email address/);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(/We never share it.*Please enter a valid email/);
    expect(input).toBeRequired();
  });

  test('has no aria-invalid when there is no error', () => {
    render(<FormField label="City" />);
    expect(screen.getByLabelText('City')).not.toHaveAttribute('aria-invalid');
  });
});
