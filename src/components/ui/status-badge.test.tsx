import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from './status-badge';

describe('StatusBadge', () => {
  it('renders a known status label', () => {
    render(<StatusBadge status="approved" />);
    expect(screen.getByText('Approved')).toBeInTheDocument();
  });

  it('falls back to a humanized label for unknown statuses', () => {
    render(<StatusBadge status="under_review" />);
    expect(screen.getByText('under review')).toBeInTheDocument();
  });
});
