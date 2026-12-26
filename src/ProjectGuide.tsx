import type { Language } from '../server/contracts';
import './project-guide.css';

type GuideProps = { lang: Language; onStart: () => void };
type Glyph = 'file' | 'field' | 'shield' | 'spark' | 'check' | 'arrow' | 'history' | 'eye';
const shapes: Record<Glyph, string> = {
 file:'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7 M9 16h7',
 field:'M3 9l9-5 9 5-9 5z M3 14l9 5 9-5 M12 4v5',
 shield:'M12 3l8 3v6c0 5-5 8-8 10-3-2-8-5-8-10V6z M8 12l3 3 5-6',
 spark:'M12 3l2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3z',
 check:'M5 12l4 4L19 6',
 arrow:'M5 12h14m-6-6 6 6-6 6',
 history:'M4 10a8 8 0 1 1 1 7 M4 4v6h6 M12 8v5l3 2',
 eye:'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0'
};
function GlyphIcon({ name }: { name: Glyph }) {
 return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={shapes[name]}/></svg>;
}
const guideCopy = {
 en: {
  intro:'INHERITANCE WORKFLOW · TRAINING DEMO',
  title:'Land inheritance,', title2:'guided by people.',
  description:'An inheritance application moves through three officers. AI highlights missing evidence; people make every decision.',
  start:'Open training demo',
  disclaimer:'Independent prototype · Synthetic data · No government affiliation',
  example:'ILLUSTRATIVE CASE',
  evidence:'Evidence checklist', sampleChecks:['Identity documents','Land record','Field report'], checked:'Checked', pending:'Pending',
  ai:'AI identifies the gap', advice:'Field report missing', officer:'Final authority stays with the officer',
  decision:'Officer verifies', decisionDetail:'Advance or return',
  workflowTitle:'Three roles, one case.',
  workflowSub:'The same record follows a clear path.',
  roles:[
   {title:'Intake officer', task:'Check application documents', detail:'Identity · relationship · land record'},
   {title:'Field officer', task:'Verify the field report', detail:'Inspection · findings'},
   {title:'Review officer', task:'Review and decide', detail:'Objections · reason · decision'}
  ],
  trust:['Evidence first','Human decision','Visible history'],
  note:'Training only. Not an official process or order. Use synthetic records, and verify AI advice.'
 },
 hi: {
  intro:'वरासत प्रक्रिया · प्रशिक्षण डेमो',
  title:'वरासत की जाँच,', title2:'फैसला अधिकारी का।',
  description:'वरासत का आवेदन तीन अधिकारियों के पास जाता है। AI बाकी प्रमाण बताता है; हर निर्णय अधिकारी लेते हैं।',
  start:'प्रशिक्षण डेमो खोलें',
  disclaimer:'स्वतंत्र प्रोटोटाइप · काल्पनिक डेटा · सरकारी संबद्धता या आधिकारिक आदेश नहीं',
  example:'काल्पनिक आवेदन का उदाहरण',
  evidence:'प्रमाण सूची', sampleChecks:['आवेदक के दस्तावेज़','खतौनी','स्थल रिपोर्ट'], checked:'जाँचा गया', pending:'जाँच बाकी',
  ai:'AI बाकी जाँच बताता है', advice:'स्थल रिपोर्ट बाकी है', officer:'अंतिम निर्णय अधिकारी ही लेते हैं',
  decision:'अधिकारी जाँचते हैं', decisionDetail:'आगे या वापस भेजें',
  workflowTitle:'तीन भूमिकाएँ, एक आवेदन।',
  workflowSub:'एक ही रिकॉर्ड हर चरण में आगे बढ़ता है।',
  roles:[
   {title:'प्रारंभिक जाँच अधिकारी',task:'आवेदन के दस्तावेज़ जाँचें',detail:'पहचान · रिश्ता · खतौनी'},
   {title:'स्थल सत्यापन अधिकारी',task:'स्थल रिपोर्ट सत्यापित करें',detail:'निरीक्षण · निष्कर्ष'},
   {title:'निर्णय समीक्षा अधिकारी',task:'समीक्षा करके निर्णय लें',detail:'आपत्ति · कारण · निर्णय'}
  ],
  trust:['प्रमाण पहले','अधिकारी का निर्णय','कार्यवाही का इतिहास'],
  note:'केवल प्रशिक्षण के लिए। यह आधिकारिक प्रक्रिया या आदेश नहीं है। काल्पनिक रिकॉर्ड इस्तेमाल करें और AI सुझावों की पुष्टि करें।'
 }
} as const;

const roleGlyphs: readonly Glyph[]=['file','field','shield'];
const trustGlyphs: readonly Glyph[]=['check','shield','history'];

export function ProjectGuide({lang,onStart}:GuideProps){
 const c=guideCopy[lang];
 return <main className="pg-guide" lang={lang}>
  <section className="pg-hero" aria-labelledby="pg-title">
   <div className="pg-intro">
    <p className="pg-kicker"><span aria-hidden="true"></span>{c.intro}</p>
    <h2 id="pg-title">{c.title}<br/><span>{c.title2}</span></h2>
    <p className="pg-lede">{c.description}</p>
    <button type="button" className="pg-cta" onClick={onStart}>{c.start}<GlyphIcon name="arrow"/></button>
    <p className="pg-disclaimer">{c.disclaimer}</p>
   </div>
   <figure className="pg-visual" aria-label={c.example}>
    <figcaption className="pg-example-label"><span>{c.example}</span><span>VR-1047</span></figcaption>
    <div className="pg-case-visual">
      <div className="pg-evidence">
       <div className="pg-visual-title"><GlyphIcon name="file"/><strong>{c.evidence}</strong></div>
       <ul className="pg-checks">{c.sampleChecks.map((label,i)=><li key={label}>
        <span className={i===2?'pg-check-pending':'pg-check-done'} aria-hidden="true">{i===2?'!':<GlyphIcon name="check"/>}</span>
        <span>{label}<span className="sr-only">, {i===2?c.pending:c.checked}</span></span></li>)}</ul>
      </div>
      <div className="pg-visual-arrow" aria-hidden="true"><GlyphIcon name="arrow"/></div>
      <div className="pg-advice">
       <GlyphIcon name="spark"/><span>{c.ai}</span><strong>{c.advice}</strong>
      </div>
      <div className="pg-visual-arrow" aria-hidden="true"><GlyphIcon name="arrow"/></div>
      <div className="pg-decision"><GlyphIcon name="shield"/><span>{c.decision}</span><strong>{c.decisionDetail}</strong></div>
    </div>
    <div className="pg-human"><GlyphIcon name="shield"/><span>{c.officer}</span></div>
   </figure>
  </section>
  <section className="pg-workflow" aria-labelledby="pg-workflow-title">
    <div className="pg-section-intro"><h2 id="pg-workflow-title">{c.workflowTitle}</h2><p>{c.workflowSub}</p></div>
    <ol className="pg-role-list">{c.roles.map((role,i)=><li key={role.title} className="pg-role">
      <div className="pg-role-track"><div className="pg-role-icon"><GlyphIcon name={roleGlyphs[i]}/><span className="pg-step">{i+1}</span></div>{i<2&&<div className="pg-track-arrow" aria-hidden="true"><GlyphIcon name="arrow"/></div>}</div>
      <div className="pg-role-copy"><h3>{role.title}</h3><p className="pg-role-task">{role.task}</p><p className="pg-role-detail">{role.detail}</p></div>
    </li>)}</ol>
  </section>
  <div className="pg-trust" role="list">{c.trust.map((item,i)=><div key={item} role="listitem"><GlyphIcon name={trustGlyphs[i]}/><span>{item}</span></div>)}</div>
  <p className="pg-note">{c.note}</p>
 </main>;
}
