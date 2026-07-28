import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from './button';

describe('Button', () => {
  it('renders the button content and variant styles', () => {
    render(<Button variant="outline">Continue</Button>);

    const button = screen.getByRole('button', { name: /continue/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('border-border');
  });

  it('supports disabled state', () => {
    render(<Button disabled>Disabled</Button>);

    expect(screen.getByRole('button', { name: /disabled/i })).toBeDisabled();
  });
});
