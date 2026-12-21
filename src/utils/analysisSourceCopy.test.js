import { describe, expect, it } from 'vitest';
import {
  analysisModelLabel,
  analysisSourceCaption,
  analysisSourceLabel,
  askAnswerCaption,
  fleetAnalysisSummary,
  ownerFacingActionTitle,
} from './analysisSourceCopy';

describe('analysis source copy', () => {
  it('describes local rules without calling them AI', () => {
    expect(analysisSourceLabel('heuristic', 'local-rules')).toBe('Local rules');
    expect(analysisModelLabel('local-agent', 'heuristic')).toBe('Local rules');
    expect(analysisSourceCaption('heuristic', 'local-rules')).toBe('Local rules');
    expect(analysisSourceCaption('pending', 'pending')).toBe('Pending');
    expect(askAnswerCaption('heuristic', 'local-agent')).toMatch(/local fleet rules/i);
    expect(askAnswerCaption('heuristic', 'local-agent')).not.toMatch(/\bAI\b/);
  });

  it('names an external model only when one is configured', () => {
    expect(analysisSourceLabel('anthropic', 'claude-sonnet-4-5')).toBe('Claude');
    expect(analysisSourceCaption('xai', 'grok-4')).toBe('Grok · grok-4');
    expect(askAnswerCaption('anthropic', 'claude-sonnet-4-5')).toBe('Answer from Claude. Approve actions in one tap.');
  });

  it('rewrites the canned local assessment without changing other summaries', () => {
    expect(fleetAnalysisSummary(
      'OwnerFleet generated a local AI-style operating assessment from current fleet telemetry.',
      'Fleet analysis is unavailable.',
    )).toBe('OwnerFleet built this operating assessment from local fleet rules and current telemetry.');
    expect(fleetAnalysisSummary('Battery is low on two vehicles.', 'fallback')).toBe('Battery is low on two vehicles.');
    expect(fleetAnalysisSummary('', 'Fleet analysis is unavailable.')).toBe('Fleet analysis is unavailable.');
    expect(fleetAnalysisSummary('Sign in to OwnerFleet before requesting AI analysis.', 'fallback'))
      .toBe('Sign in to OwnerFleet before requesting fleet analysis.');
    expect(ownerFacingActionTitle('Generate daily AI fleet brief')).toBe('Generate daily owner brief');
    expect(ownerFacingActionTitle('Review pricing opportunities')).toBe('Review pricing opportunities');
  });
});