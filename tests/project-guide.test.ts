import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ProjectGuide } from '../src/ProjectGuide';
import type { Language } from '../server/contracts';

function renderGuide(lang: Language): string {
  return renderToStaticMarkup(createElement(ProjectGuide, { lang, onStart: () => undefined }));
}
describe('bilingual project introduction', () => {
  it('explains all officer roles, evidence and human control in English', () => {
    const html = renderGuide('en');
    for (const label of [
      'Intake officer',
      'Field officer',
      'Review officer',
      'Evidence checklist',
      'Final authority stays with the officer',
      'No government affiliation',
    ])
      expect(html).toContain(label);
    expect(html).toContain('lang="en"');
    expect(html).toContain('See the workflow in action.');
    expect(html).toContain('/media/civicflow-walkthrough.mp4');
    expect(html).toContain('preload="metadata"');
    expect(html).not.toContain('autoplay');
    expect(html.match(/Open training demo/g)).toHaveLength(1);
  });
  it('provides corresponding Hindi content and training disclaimers', () => {
    const html = renderGuide('hi');
    for (const label of [
      'प्रारंभिक जाँच अधिकारी',
      'स्थल सत्यापन अधिकारी',
      'निर्णय समीक्षा अधिकारी',
      'प्रमाण सूची',
      'अंतिम निर्णय अधिकारी ही लेते हैं',
      'सरकारी संबद्धता या आधिकारिक आदेश नहीं',
    ])
      expect(html).toContain(label);
    expect(html).toContain('lang="hi"');
    expect(html).toContain('काम करने की प्रक्रिया देखें।');
    expect(html).toContain('/media/civicflow-walkthrough.mp4');
    expect(html.match(/प्रशिक्षण डेमो खोलें/g)).toHaveLength(1);
  });
});
