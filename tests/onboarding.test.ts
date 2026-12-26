import { describe, expect, it } from 'vitest';
import { guideSteps, guideStorageKey } from '../src/OnboardingGuide';
import type { Role, Language } from '../server/contracts';

describe('first-login guide content', () => {
  const roles: Role[] = ['intake', 'field', 'review'];
  const languages: Language[] = ['hi', 'en'];
  it('has four concise steps for each role and language', () => {
    for (const role of roles)
      for (const lang of languages) {
        const steps = guideSteps(role, lang);
        expect(steps).toHaveLength(4);
        for (const step of steps) {
          expect(step.title.length).toBeGreaterThan(0);
          expect(step.points).toHaveLength(2);
          expect(step.points.every((point) => point.length > 10)).toBe(true);
        }
      }
  });
  it('explains distinct stage checks and human authority', () => {
    expect(guideSteps('intake', 'en')[1].points.join(' ')).toContain('death certificate');
    expect(guideSteps('field', 'en')[1].points.join(' ')).toContain('field inspection report');
    expect(guideSteps('review', 'en')[1].points.join(' ')).toContain('objections block approval');
    expect(guideSteps('review', 'en')[2].points.join(' ')).toContain(
      'cannot change an application decision',
    );
    expect(guideSteps('review', 'en')[3].points.join(' ')).toContain('read-only');
  });
  it('stores only separate versioned role keys', () => {
    expect(new Set(roles.map(guideStorageKey)).size).toBe(roles.length);
    expect(roles.map(guideStorageKey)).toEqual([
      'varasat-onboarding-v1:intake',
      'varasat-onboarding-v1:field',
      'varasat-onboarding-v1:review',
    ]);
  });
});
