import type { Language } from '../server/contracts';
import './project-guide.css';

type GuideProps = { lang: Language; onStart: () => void };
type Glyph = 'file' | 'field' | 'shield' | 'spark' | 'check' | 'arrow' | 'history' | 'eye';
const shapes: Record<Glyph, string> = {
  file: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7 M9 16h7',
  field: 'M3 9l9-5 9 5-9 5z M3 14l9 5 9-5 M12 4v5',
  shield: 'M12 3l8 3v6c0 5-5 8-8 10-3-2-8-5-8-10V6z M8 12l3 3 5-6',
  spark: 'M12 3l2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3z',
  check: 'M5 12l4 4L19 6',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  history: 'M4 10a8 8 0 1 1 1 7 M4 4v6h6 M12 8v5l3 2',
  eye: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
};
function GlyphIcon({ name }: { name: Glyph }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={shapes[name]} />
    </svg>
  );
}
const guideCopy = {
  en: {
    intro: 'INHERITANCE WORKFLOW · TRAINING DEMO',
    title: 'Land inheritance,',
    title2: 'guided by people.',
    description:
      'An inheritance application moves through three officers. AI highlights missing evidence; people make every decision.',
    start: 'Open training demo',
    videoTitle: 'See the workflow in action.',
    videoLabel: 'CivicFlow AI walkthrough',
    videoDuration: '1 min 21 sec · English captions',
    videoFallback: 'Download the walkthrough video',
    disclaimer: 'Independent prototype · Synthetic data · No government affiliation',
    example: 'ILLUSTRATIVE CASE',
    evidence: 'Evidence checklist',
    sampleChecks: ['Death certificate', 'Land record', 'Field report'],
    checked: 'Checked',
    pending: 'Pending',
    ai: 'AI identifies the gap',
    advice: 'Field report missing',
    officer: 'Final authority stays with the officer',
    decision: 'Officer verifies',
    decisionDetail: 'Advance or return',
    workflowTitle: 'Three roles, one case.',
    workflowSub: 'The same record follows a clear path.',
    roles: [
      {
        title: 'Intake officer',
        task: 'Check application documents',
        detail: 'Identity · relationship · land record',
      },
      { title: 'Field officer', task: 'Verify the field report', detail: 'Inspection · findings' },
      {
        title: 'Review officer',
        task: 'Review and decide',
        detail: 'Objections · reason · decision',
      },
    ],
    story: 'Follow one fictional application',
    applicant: 'Inheritance application',
    region: 'Training village · Uttar Pradesh',
    beforeTitle: 'From scattered papers to one clear case.',
    before: 'Without a shared view',
    beforeLabels: ['Paper documents', 'Missing field report', 'Unclear next step'],
    after: 'With Varasat Sahayak',
    afterLabels: ['Evidence checklist', 'Field report pending', 'Field officer next'],
    caseStatus: 'Awaiting field check',
    priority: 'Needs checking',
    record: 'Khata 012 · Gata 204',
    aiTitle: 'AI spots the gap. The officer closes it.',
    aiSub: 'Illustration of a real workbench step',
    assistantLabel: 'AI assistance',
    finding: 'Field report has not been checked.',
    action: 'Verify the inspection report before advancing.',
    advisory: 'Advice, not a decision',
    humanLabel: 'Officer decision',
    reasonLabel: 'Decision reason',
    reasonExample: 'Inspection report verified.',
    advance: 'Advance',
    returnCase: 'Return',
    final: 'Only the review officer can approve or reject.',
    traceTitle: 'Every handoff leaves a trail.',
    traceSub: 'The same case, from first check to final decision.',
    events: [
      {
        stage: 'Intake officer',
        action: 'Documents checked',
        detail: 'Death certificate · relationship · land record',
      },
      {
        stage: 'AI assistance',
        action: 'Missing field report flagged',
        detail: 'Officer reviewed the suggestion',
      },
      {
        stage: 'Field officer',
        action: 'Field report verified',
        detail: 'Reason recorded before advancing',
      },
      {
        stage: 'Review officer',
        action: 'Notice & objections reviewed',
        detail: 'Human decision recorded',
      },
    ],
    accessTitle: 'One workbench, two languages.',
    accessSub: 'Read in Hindi or English on a phone or desktop.',
    languageTitle: 'Language',
    phoneTitle: 'Case sections',
    phoneLabels: ['Evidence checklist', 'AI assistance', 'Officer decision', 'Activity history'],
    closeTitle: 'Take the next case.',
    closeSub: 'Choose a training role and follow the evidence.',
    closeAction: 'Choose an officer role',
    trust: ['Evidence first', 'Human decision', 'Visible history'],
    note: 'Training only. Not an official process or order. Use synthetic records, and verify AI advice.',
  },
  hi: {
    intro: 'वरासत प्रक्रिया · प्रशिक्षण डेमो',
    title: 'वरासत की जाँच,',
    title2: 'फैसला अधिकारी का।',
    description:
      'वरासत का आवेदन तीन अधिकारियों के पास जाता है। AI बाकी प्रमाण बताता है; हर निर्णय अधिकारी लेते हैं।',
    start: 'प्रशिक्षण डेमो खोलें',
    videoTitle: 'काम करने की प्रक्रिया देखें।',
    videoLabel: 'CivicFlow AI का वीडियो परिचय',
    videoDuration: '1 मिनट 21 सेकंड · अंग्रेज़ी कैप्शन',
    videoFallback: 'वीडियो डाउनलोड करें',
    disclaimer: 'स्वतंत्र प्रोटोटाइप · काल्पनिक डेटा · सरकारी संबद्धता या आधिकारिक आदेश नहीं',
    example: 'काल्पनिक आवेदन का उदाहरण',
    evidence: 'प्रमाण सूची',
    sampleChecks: ['मृत्यु प्रमाण', 'खतौनी', 'स्थल रिपोर्ट'],
    checked: 'जाँचा गया',
    pending: 'जाँच बाकी',
    ai: 'AI बाकी जाँच बताता है',
    advice: 'स्थल रिपोर्ट बाकी है',
    officer: 'अंतिम निर्णय अधिकारी ही लेते हैं',
    decision: 'अधिकारी जाँचते हैं',
    decisionDetail: 'आगे या वापस भेजें',
    workflowTitle: 'तीन भूमिकाएँ, एक आवेदन।',
    workflowSub: 'एक ही रिकॉर्ड हर चरण में आगे बढ़ता है।',
    roles: [
      {
        title: 'प्रारंभिक जाँच अधिकारी',
        task: 'आवेदन के दस्तावेज़ जाँचें',
        detail: 'पहचान · रिश्ता · खतौनी',
      },
      {
        title: 'स्थल सत्यापन अधिकारी',
        task: 'स्थल रिपोर्ट सत्यापित करें',
        detail: 'निरीक्षण · निष्कर्ष',
      },
      {
        title: 'निर्णय समीक्षा अधिकारी',
        task: 'समीक्षा करके निर्णय लें',
        detail: 'आपत्ति · कारण · निर्णय',
      },
    ],
    story: 'एक काल्पनिक आवेदन का सफर',
    applicant: 'वरासत आवेदन',
    region: 'काल्पनिक गाँव · उत्तर प्रदेश',
    beforeTitle: 'बिखरे कागज़ों से एक साफ़ रिकॉर्ड तक।',
    before: 'साझा रिकॉर्ड के बिना',
    beforeLabels: ['कागज़ी दस्तावेज़', 'स्थल रिपोर्ट बाकी', 'अगला कदम अस्पष्ट'],
    after: 'वरासत सहायक के साथ',
    afterLabels: ['प्रमाण सूची', 'स्थल रिपोर्ट बाकी', 'अगले स्थल अधिकारी'],
    caseStatus: 'स्थल जाँच बाकी',
    priority: 'जाँच बाकी',
    record: 'खाता 012 · गाटा 204',
    aiTitle: 'AI कमी बताए, अधिकारी जाँच पूरी करें।',
    aiSub: 'कार्य स्क्रीन का उदाहरण',
    assistantLabel: 'AI सहायता',
    finding: 'स्थल रिपोर्ट की जाँच बाकी है।',
    action: 'आगे भेजने से पहले निरीक्षण रिपोर्ट जाँचें।',
    advisory: 'सुझाव, निर्णय नहीं',
    humanLabel: 'अधिकारी का निर्णय',
    reasonLabel: 'निर्णय का कारण',
    reasonExample: 'निरीक्षण रिपोर्ट जाँच ली गई।',
    advance: 'आगे भेजें',
    returnCase: 'वापस भेजें',
    final: 'केवल समीक्षा अधिकारी स्वीकृति या अस्वीकृति देते हैं।',
    traceTitle: 'हर कदम का रिकॉर्ड रहता है।',
    traceSub: 'पहली जाँच से अंतिम निर्णय तक एक ही आवेदन।',
    events: [
      {
        stage: 'प्रारंभिक जाँच अधिकारी',
        action: 'दस्तावेज़ों की जाँच',
        detail: 'मृत्यु प्रमाण · रिश्ता · खतौनी',
      },
      { stage: 'AI सहायता', action: 'स्थल रिपोर्ट बाकी बताई', detail: 'अधिकारी ने सुझाव देखा' },
      {
        stage: 'स्थल सत्यापन अधिकारी',
        action: 'स्थल रिपोर्ट की जाँच',
        detail: 'आगे भेजने का कारण दर्ज',
      },
      {
        stage: 'निर्णय समीक्षा अधिकारी',
        action: 'सूचना और आपत्तियाँ जाँची',
        detail: 'अधिकारी का निर्णय दर्ज',
      },
    ],
    accessTitle: 'एक कार्य स्क्रीन, दो भाषाएँ।',
    accessSub: 'फ़ोन या कंप्यूटर पर हिंदी और English में पढ़ें।',
    languageTitle: 'भाषा',
    phoneTitle: 'आवेदन के भाग',
    phoneLabels: ['प्रमाण सूची', 'AI सहायता', 'अधिकारी का निर्णय', 'कार्यवाही इतिहास'],
    closeTitle: 'अब एक आवेदन खुद देखें।',
    closeSub: 'प्रशिक्षण भूमिका चुनें और प्रमाणों की जाँच करें।',
    closeAction: 'अधिकारी की भूमिका चुनें',
    trust: ['प्रमाण पहले', 'अधिकारी का निर्णय', 'कार्यवाही का इतिहास'],
    note: 'केवल प्रशिक्षण के लिए। यह आधिकारिक प्रक्रिया या आदेश नहीं है। काल्पनिक रिकॉर्ड इस्तेमाल करें और AI सुझावों की पुष्टि करें।',
  },
} as const;

const roleGlyphs: readonly Glyph[] = ['file', 'field', 'shield'];
const trustGlyphs: readonly Glyph[] = ['check', 'shield', 'history'];

export function ProjectGuide({ lang, onStart }: GuideProps) {
  const c = guideCopy[lang];
  return (
    <main className="pg-guide" lang={lang}>
      <section className="pg-hero" aria-labelledby="pg-title">
        <div className="pg-intro">
          <p className="pg-kicker">
            <span aria-hidden="true"></span>
            {c.intro}
          </p>
          <h2 id="pg-title">
            {c.title}
            <br />
            <span>{c.title2}</span>
          </h2>
          <p className="pg-lede">{c.description}</p>
          <button type="button" className="pg-cta" onClick={onStart}>
            {c.start}
            <GlyphIcon name="arrow" />
          </button>
          <p className="pg-disclaimer">{c.disclaimer}</p>
        </div>
        <figure className="pg-visual" aria-label={c.example}>
          <figcaption className="pg-example-label">
            <span>{c.example}</span>
            <span>VR-1047</span>
          </figcaption>
          <div className="pg-case-heading">
            <div>
              <strong>{c.applicant}</strong>
              <small>{c.region}</small>
            </div>
            <span>{c.caseStatus}</span>
          </div>
          <div className="pg-case-visual">
            <div className="pg-evidence">
              <div className="pg-visual-title">
                <GlyphIcon name="file" />
                <strong>{c.evidence}</strong>
              </div>
              <ul className="pg-checks">
                {c.sampleChecks.map((label, i) => (
                  <li key={label}>
                    <span
                      className={i === 2 ? 'pg-check-pending' : 'pg-check-done'}
                      aria-hidden="true"
                    >
                      {i === 2 ? '!' : <GlyphIcon name="check" />}
                    </span>
                    <span>
                      {label}
                      <span className="sr-only">, {i === 2 ? c.pending : c.checked}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="pg-visual-arrow" aria-hidden="true">
              <GlyphIcon name="arrow" />
            </div>
            <div className="pg-advice">
              <GlyphIcon name="spark" />
              <span>{c.ai}</span>
              <strong>{c.advice}</strong>
            </div>
            <div className="pg-visual-arrow" aria-hidden="true">
              <GlyphIcon name="arrow" />
            </div>
            <div className="pg-decision">
              <GlyphIcon name="shield" />
              <span>{c.decision}</span>
              <strong>{c.decisionDetail}</strong>
            </div>
          </div>
          <div className="pg-human">
            <GlyphIcon name="shield" />
            <span>{c.officer}</span>
          </div>
        </figure>
      </section>
      <section className="pg-walkthrough" aria-labelledby="pg-video-title">
        <div className="pg-walkthrough-heading">
          <h2 id="pg-video-title">{c.videoTitle}</h2>
          <span>{c.videoDuration}</span>
        </div>
        <video
          className="pg-walkthrough-video"
          aria-label={c.videoLabel}
          controls
          playsInline
          preload="metadata"
          poster="/media/civicflow-walkthrough-poster.jpg"
        >
          <source src="/media/civicflow-walkthrough.mp4" type="video/mp4" />
          <a href="/media/civicflow-walkthrough.mp4">{c.videoFallback}</a>
        </video>
      </section>
      <section className="pg-story-section pg-before-section" aria-labelledby="pg-before-title">
        <div className="pg-story-head">
          <span className="pg-chapter">01 / {c.story}</span>
          <h2 id="pg-before-title">{c.beforeTitle}</h2>
        </div>
        <div className="pg-comparison">
          <figure className="pg-paper-art">
            <figcaption>{c.before}</figcaption>
            <div className="pg-paper-stack" aria-hidden="true">
              <div className="pg-paper pg-paper-back"></div>
              <div className="pg-paper pg-paper-middle"></div>
              <div className="pg-paper pg-paper-front">
                <GlyphIcon name="file" />
                <i />
                <i />
                <i />
                <span>?</span>
              </div>
            </div>
            <ul>
              {c.beforeLabels.map((item) => (
                <li key={item}>
                  <span aria-hidden="true">—</span>
                  {item}
                </li>
              ))}
            </ul>
          </figure>
          <div className="pg-comparison-arrow">
            <GlyphIcon name="arrow" />
          </div>
          <figure className="pg-record-art">
            <figcaption>{c.after}</figcaption>
            <div className="pg-record-preview">
              <div className="pg-record-top">
                <GlyphIcon name="file" />
                <strong>VR-1047</strong>
                <span>{c.priority}</span>
              </div>
              <p>{c.record}</p>
              <ul>
                {c.afterLabels.map((item, i) => (
                  <li key={item}>
                    <span
                      className={i === 1 ? 'pg-check-pending' : 'pg-check-done'}
                      aria-hidden="true"
                    >
                      {i === 1 ? '!' : <GlyphIcon name="check" />}
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </figure>
        </div>
      </section>
      <section className="pg-story-section pg-workflow" aria-labelledby="pg-workflow-title">
        <div className="pg-story-head">
          <span className="pg-chapter">02 / VR-1047</span>
          <h2 id="pg-workflow-title">{c.workflowTitle}</h2>
          <p>{c.workflowSub}</p>
        </div>
        <ol className="pg-role-list">
          {c.roles.map((role, i) => (
            <li key={role.title} className="pg-role">
              <div className="pg-role-track">
                <div className="pg-role-icon">
                  <GlyphIcon name={roleGlyphs[i]} />
                  <span className="pg-step">{i + 1}</span>
                </div>
                {i < 2 && (
                  <div className="pg-track-arrow" aria-hidden="true">
                    <GlyphIcon name="arrow" />
                  </div>
                )}
              </div>
              <div className="pg-role-copy">
                <h3>{role.title}</h3>
                <p className="pg-role-task">{role.task}</p>
                <p className="pg-role-detail">{role.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section className="pg-story-section pg-ai-section" aria-labelledby="pg-ai-title">
        <div className="pg-story-head">
          <span className="pg-chapter">03 / AI + {c.humanLabel}</span>
          <h2 id="pg-ai-title">{c.aiTitle}</h2>
          <p>{c.aiSub}</p>
        </div>
        <figure className="pg-workbench" aria-label={c.aiSub}>
          <div className="pg-workbench-top">
            <span>VR-1047</span>
            <span>{c.caseStatus}</span>
          </div>
          <div className="pg-workbench-body">
            <div className="pg-ai-panel">
              <h3>
                <GlyphIcon name="spark" />
                {c.assistantLabel}
              </h3>
              <span className="pg-advisory-tag">{c.advisory}</span>
              <strong>{c.finding}</strong>
              <p>{c.action}</p>
            </div>
            <div className="pg-workbench-divider" aria-hidden="true">
              <GlyphIcon name="arrow" />
            </div>
            <div className="pg-human-panel">
              <h3>
                <GlyphIcon name="shield" />
                {c.humanLabel}
              </h3>
              <span className="pg-reason-label">{c.reasonLabel}</span>
              <div className="pg-reason-example">{c.reasonExample}</div>
              <div className="pg-example-actions">
                <span>{c.returnCase}</span>
                <span>
                  {c.advance}
                  <GlyphIcon name="arrow" />
                </span>
              </div>
            </div>
          </div>
          <figcaption className="pg-human">
            <GlyphIcon name="shield" />
            {c.final}
          </figcaption>
        </figure>
      </section>
      <section className="pg-story-section pg-trace-section" aria-labelledby="pg-trace-title">
        <div className="pg-story-head">
          <span className="pg-chapter">04 / VR-1047</span>
          <h2 id="pg-trace-title">{c.traceTitle}</h2>
          <p>{c.traceSub}</p>
        </div>
        <div className="pg-trace-grid">
          <ol className="pg-timeline">
            {c.events.map((item, i) => (
              <li key={item.action}>
                <div className="pg-timeline-dot">
                  <GlyphIcon name={i === 1 ? 'spark' : i === 3 ? 'shield' : 'check'} />
                </div>
                <div>
                  <small>{item.stage}</small>
                  <h3>{item.action}</h3>
                  <p>{item.detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <aside className="pg-access">
            <h3>{c.accessTitle}</h3>
            <p>{c.accessSub}</p>
            <div className="pg-device-pair" aria-hidden="true">
              <div className="pg-desktop">
                <div className="pg-device-bar">
                  <i />
                  <i />
                  <i />
                </div>
                <div className="pg-desktop-body">
                  <div className="pg-device-sidebar">
                    <i />
                    <i />
                    <i />
                  </div>
                  <div>
                    <span>VR-1047</span>
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
              </div>
              <div className="pg-phone">
                <div className="pg-device-bar">
                  <i />
                </div>
                <b>VR-1047</b>
                {c.phoneLabels.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </div>
            <div className="pg-languages">
              <span>{c.languageTitle}</span>
              <strong>हिंदी</strong>
              <strong>English</strong>
            </div>
          </aside>
        </div>
      </section>
      <div className="pg-trust" role="list">
        {c.trust.map((item, i) => (
          <div key={item} role="listitem">
            <GlyphIcon name={trustGlyphs[i]} />
            <span>{item}</span>
          </div>
        ))}
      </div>
      <section className="pg-close">
        <div>
          <span className="pg-chapter">05 / {c.example}</span>
          <h2>{c.closeTitle}</h2>
          <p>{c.closeSub}</p>
        </div>
        <button type="button" className="pg-cta pg-close-cta" onClick={onStart}>
          {c.closeAction}
          <GlyphIcon name="arrow" />
        </button>
      </section>
      <p className="pg-note">{c.note}</p>
    </main>
  );
}
