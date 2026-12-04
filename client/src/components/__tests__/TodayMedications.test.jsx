import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TodayMedications from '../TodayMedications';
import { healthApi } from '../../api/endpoints';

vi.mock('../../api/endpoints', () => ({
  healthApi: { markDose: vi.fn(), unmarkDose: vi.fn() },
}));

const doses = [
  { medicationId: 'm1', name: 'Metformin', dosage: '500 mg', time: '08:00', taken: true },
  { medicationId: 'm2', name: 'Lisinopril', dosage: '10 mg', time: '20:00', taken: false },
];

describe('TodayMedications', () => {
  test('shows progress and readable times', () => {
    render(<TodayMedications seniorId="s1" date="2026-12-04" doses={doses} />);
    expect(screen.getByText(/1 of 2/)).toBeInTheDocument();
    expect(screen.getByText('8:00 PM')).toBeInTheDocument();
  });

  test('marking a dose calls the API and announces the change', async () => {
    healthApi.markDose.mockResolvedValue({});
    const onChange = vi.fn();
    render(<TodayMedications seniorId="s1" date="2026-12-04" doses={doses} onChange={onChange} />);

    const button = screen.getByRole('button', { name: /Mark as taken.*Lisinopril/ });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(button);

    expect(healthApi.markDose).toHaveBeenCalledWith('s1', 'm2', {
      date: '2026-12-04',
      time: '20:00',
    });
    expect(onChange).toHaveBeenCalled();
    expect(await screen.findByText(/Lisinopril at 8:00 PM marked as taken/)).toBeInTheDocument();
  });

  test('shows an error message when the API fails', async () => {
    healthApi.unmarkDose.mockRejectedValue(new Error('Cannot reach the server'));
    render(<TodayMedications seniorId="s1" date="2026-12-04" doses={doses} />);
    await userEvent.click(screen.getByRole('button', { name: /Taken.*Metformin/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
  });

  test('shows a friendly message when nothing is scheduled', () => {
    render(<TodayMedications seniorId="s1" date="2026-12-04" doses={[]} />);
    expect(screen.getByText(/No medications scheduled/)).toBeInTheDocument();
  });
});
