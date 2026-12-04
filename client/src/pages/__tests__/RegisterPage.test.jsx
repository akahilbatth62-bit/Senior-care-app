import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import RegisterPage from '../RegisterPage';
import { AuthContext } from '../../context/authContextObject';

function renderPage(register = vi.fn()) {
  render(
    <AuthContext.Provider value={{ user: null, register }}>
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
  return register;
}

describe('RegisterPage', () => {
  test('shows field errors and does not call the API when the form is empty', async () => {
    const register = renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Please fix the highlighted fields');
    expect(screen.getByLabelText(/Full name/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(/Please choose "I'm a Senior"/)).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  test('submits a valid senior sign-up (without the confirm field)', async () => {
    const register = renderPage(vi.fn().mockResolvedValue({}));
    await userEvent.click(screen.getByLabelText(/I'm a Senior/));
    await userEvent.type(screen.getByLabelText(/Full name/), 'Margaret Thompson');
    await userEvent.type(screen.getByLabelText(/Email address/), 'margaret@example.com');
    await userEvent.type(screen.getByLabelText(/^City/), 'Mississauga');
    await userEvent.type(screen.getByLabelText(/^Password \(required\)/), 'Str0ngPass');
    await userEvent.type(screen.getByLabelText(/Confirm password/), 'Str0ngPass');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(register).toHaveBeenCalledWith({
      role: 'senior',
      name: 'Margaret Thompson',
      email: 'margaret@example.com',
      city: 'Mississauga',
      password: 'Str0ngPass',
    });
  });

  test('flags mismatched passwords', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText(/^Password \(required\)/), 'Str0ngPass');
    await userEvent.type(screen.getByLabelText(/Confirm password/), 'Different1');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByText('The passwords do not match')).toBeInTheDocument();
  });
});
