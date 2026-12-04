import { render, screen, within } from '@testing-library/react';
import PasswordStrength from '../PasswordStrength';
import { checkPassword } from '../../utils/password';

describe('PasswordStrength', () => {
  test('shows every rule as "not met" for an empty password', () => {
    render(<PasswordStrength password="" />);
    const list = screen.getByRole('list', { name: 'Password requirements' });
    expect(within(list).getAllByText(/not met yet/)).toHaveLength(4);
    expect(screen.getByText('Too weak')).toBeInTheDocument();
  });

  test('marks rules as met as the password improves', () => {
    render(<PasswordStrength password="Str0ngPass" />);
    expect(screen.queryByText(/not met yet/)).not.toBeInTheDocument();
    expect(screen.getByText('Strong')).toBeInTheDocument();
  });

  test('checkPassword uses the same rules as the server', () => {
    expect(checkPassword('password1').valid).toBe(false); // no uppercase
    expect(checkPassword('Abcdefg1').valid).toBe(true);
  });
});
