import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import HowItWorksMonument from './HowItWorksMonument';

describe('HowItWorksMonument', () => {
  it('describes daily action plans without claiming AI', () => {
    render(<HowItWorksMonument onNavigate={vi.fn()} />);

    expect(screen.getByText('Get daily action plans')).toBeInTheDocument();
    expect(screen.queryByText(/\bAI\b/)).not.toBeInTheDocument();
  });
});
