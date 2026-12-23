import { render, screen } from '@testing-library/preact';

it('renders Preact inside happy-dom', () => {
  render(<p>scrollflip</p>);
  expect(screen.getByText('scrollflip')).toBeInTheDocument();
});
