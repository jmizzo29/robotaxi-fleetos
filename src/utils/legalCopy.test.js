import { describe, expect, it } from 'vitest';
import { legalCopy, legalNavLinks } from './legalCopy';

describe('legalCopy', () => {
  it('includes privacy and terms sections', () => {
    expect(legalCopy.privacy.sections.length).toBeGreaterThan(0);
    expect(legalCopy.terms.sections.length).toBeGreaterThan(0);
  });

  it('exposes legal nav links for About and menu', () => {
    expect(legalNavLinks.map((link) => link.route)).toEqual(['privacy', 'terms']);
  });

  it('keeps the Tesla non-affiliation disclaimer', () => {
    expect(legalCopy.terms.sections.some(([title, body]) => (
      title === 'Tesla boundary' && /not affiliated with or endorsed by Tesla/i.test(body)
    ))).toBe(true);
  });

  it('describes fleet recommendations without claiming AI', () => {
    const whyWeUseIt = legalCopy.privacy.sections.find(([title]) => title === 'Why we use it')?.[1] || '';
    expect(whyWeUseIt).toMatch(/fleet recommendations/i);
    expect(whyWeUseIt).not.toMatch(/\bAI\b/);
  });
});
