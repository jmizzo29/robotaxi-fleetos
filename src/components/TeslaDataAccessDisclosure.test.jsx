import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import TeslaDataAccessDisclosure from './TeslaDataAccessDisclosure';

describe('TeslaDataAccessDisclosure', () => {
  it('describes on-demand cached REST reads and does not claim Fleet Telemetry streaming', () => {
    render(<TeslaDataAccessDisclosure compact />);
    expect(screen.getByText(/On-demand cached REST reads/i)).toBeInTheDocument();
    expect(screen.getByText(/streaming is not enabled/i)).toBeInTheDocument();
    expect(screen.queryByText(/Streaming if enabled/i)).not.toBeInTheDocument();
  });

  it('describes owner automations without claiming AI agent features', () => {
    render(<TeslaDataAccessDisclosure compact />);
    expect(screen.getByText(/owner automations/i)).toBeInTheDocument();
    expect(screen.queryByText(/\bAI\b/)).not.toBeInTheDocument();
    expect(screen.queryByText(/AI agent/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/AI fleet/i)).not.toBeInTheDocument();
  });
});
