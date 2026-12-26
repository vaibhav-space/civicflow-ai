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
  intro:'EXPLORE THE TRAINING WORKFLOW', title:'From application to accountable decision', description:'See how a revenue officer can move a land-inheritance application through document checks, field verification and decision review, with AI guidance and a visible history.',
  start:'Open training demo', disclaimer:'Independent prototype · Synthetic Uttar Pradesh records · No government affiliation or official orders',
  glimpse:'EXAMPLE CASE', sampleCase:'VR-1047 · Synthetic applicant', sampleLocation:'Training record · Gata 48', exampleStage:'Field verification', evidence:'Evidence checklist', sampleChecks:['Applicant documents checked','Land record checked','Field report pending'],
  ai:'AI assistance', sampleAdvice:'Check the field report before moving to the review stage.', officer:'Final authority stays with the officer',
  workflowTitle:'One record. Three officer roles.', workflowSub:'Each step has a distinct responsibility. The application moves forward only when the officer completes the checks.',
  roles:[
   { title:'Intake officer', task:'Receive and check the application', evidence:'Death certificate, relationship proof, land record', ai:'Highlights missing checklist items.', output:'Send a verified record to field verification.' },
   { title:'Field officer', task:'Verify findings on the ground', evidence:'Field report and officer notes', ai:'Suggests next evidence checks.', output:'Send to decision review or return for correction.' },
   { title:'Review officer', task:'Check objections and decide', evidence:'Notice, objection status and decision reason', ai:'Surfaces remaining checks for the officer.', output:'Approve, reject or return with a recorded reason.' }
  ],
  evidenceLabel:'Evidence', aiLabel:'AI support', resultLabel:'Officer action',
  trustTitle:'Designed for human control', trustSub:'The assistant helps navigate checks. It does not replace legal or administrative judgment.',
  trust:[
   { title:'Evidence-first', text:'The checklist and saved findings make it clear what has been checked and what remains.' },
   { title:'Human decisions', text:'The officer chooses the next action. Approval requires verified evidence and no unresolved objections.' },
   { title:'Visible history', text:'Evidence changes, AI suggestions and decisions are recorded for review and handoff.' }
  ],
  tryTitle:'Try the workflow yourself', tryDescription:'Choose an officer role and a training application. Review evidence, request a suggestion and follow the next step. Switch roles to see the full journey.',
  note:'The demo simulates a simplified inheritance workflow; it is not a substitute for official procedures. AI suggestions may be incorrect. No real personal information should be entered.'
 },
 hi: {
  intro:'प्रशिक्षण प्रक्रिया देखें', title:'आवेदन से जिम्मेदार निर्णय तक', description:'देखें कि राजस्व अधिकारी वरासत के आवेदन में दस्तावेज़ जाँच, स्थल सत्यापन और निर्णय समीक्षा कैसे करते हैं। AI सुझाव और कार्यवाही का इतिहास हर चरण में मदद करते हैं।',
  start:'प्रशिक्षण डेमो खोलें', disclaimer:'स्वतंत्र प्रोटोटाइप · उत्तर प्रदेश का काल्पनिक प्रशिक्षण डेटा · सरकारी संबद्धता या आधिकारिक आदेश नहीं',
  glimpse:'उदाहरण आवेदन', sampleCase:'VR-1047 · काल्पनिक आवेदक', sampleLocation:'प्रशिक्षण रिकॉर्ड · गाटा 48', exampleStage:'स्थल सत्यापन', evidence:'प्रमाण सूची', sampleChecks:['आवेदक के दस्तावेज़ जाँचे गए','खतौनी जाँची गई','स्थल रिपोर्ट की जाँच बाकी'],
  ai:'AI सहायता', sampleAdvice:'निर्णय समीक्षा में भेजने से पहले स्थल रिपोर्ट की जाँच करें।', officer:'अंतिम निर्णय अधिकारी ही लेते हैं',
  workflowTitle:'एक आवेदन। अधिकारी की तीन भूमिकाएँ।', workflowSub:'हर चरण की अलग जिम्मेदारी है। अधिकारी जरूरी जाँच पूरी करने के बाद ही आवेदन आगे भेजते हैं।',
  roles:[
   { title:'प्रारंभिक जाँच अधिकारी', task:'आवेदन प्राप्त करें और दस्तावेज़ जाँचें', evidence:'मृत्यु प्रमाण, रिश्ते का प्रमाण, खतौनी', ai:'बाकी जरूरी प्रमाण बताता है।', output:'जाँचे गए आवेदन को स्थल सत्यापन में भेजें।' },
   { title:'स्थल सत्यापन अधिकारी', task:'स्थल पर जाँच के निष्कर्ष दर्ज करें', evidence:'स्थल रिपोर्ट और अधिकारी की टिप्पणी', ai:'अगले जरूरी प्रमाण की जाँच सुझाता है।', output:'निर्णय समीक्षा में भेजें या सुधार के लिए वापस करें।' },
   { title:'निर्णय समीक्षा अधिकारी', task:'आपत्तियाँ जाँचें और निर्णय लें', evidence:'सूचना, आपत्ति की स्थिति और निर्णय का कारण', ai:'अधिकारी को बाकी जाँचों की जानकारी देता है।', output:'कारण सहित स्वीकृत, अस्वीकृत या वापस भेजें।' }
  ],
  evidenceLabel:'प्रमाण', aiLabel:'AI की सहायता', resultLabel:'अधिकारी की कार्रवाई',
  trustTitle:'निर्णय का अधिकार अधिकारी के पास', trustSub:'सहायक जाँच प्रक्रिया समझने में मदद करता है, लेकिन कानूनी या प्रशासनिक निर्णय नहीं लेता।',
  trust:[
   { title:'प्रमाण पहले', text:'प्रमाण सूची और सुरक्षित निष्कर्ष बताते हैं कि कौन सी जाँच पूरी है और कौन सी बाकी है।' },
   { title:'अधिकारी का निर्णय', text:'अधिकारी स्वयं अगली कार्रवाई चुनते हैं। स्वीकृति के लिए जरूरी प्रमाण जाँचना और आपत्तियाँ सुलझाना आवश्यक है।' },
   { title:'कार्यवाही का इतिहास', text:'प्रमाणों में बदलाव, AI सुझाव और निर्णय दर्ज होते हैं, ताकि अगला अधिकारी उन्हें देख सके।' }
  ],
  tryTitle:'खुद प्रक्रिया आज़माएँ', tryDescription:'प्रशिक्षण भूमिका और एक आवेदन चुनें। प्रमाण देखें, सुझाव माँगें और अगला चरण पूरा करें। पूरी प्रक्रिया देखने के लिए भूमिका बदलें।',
  note:'यह डेमो वरासत प्रक्रिया का सरल प्रशिक्षण रूप है, आधिकारिक प्रक्रिया का विकल्प नहीं। AI के सुझाव गलत हो सकते हैं। वास्तविक निजी जानकारी दर्ज न करें।'
 }
} as const;
const roleGlyphs: readonly Glyph[]=['file','field','shield'];
const trustGlyphs: readonly Glyph[]=['check','eye','history'];

export function ProjectGuide({lang,onStart}:GuideProps){
 const c=guideCopy[lang];
 return <main className="pg-guide" lang={lang}>
  <section className="pg-hero" aria-labelledby="pg-title">
   <div className="pg-intro">
    <p className="pg-kicker"><span aria-hidden="true"></span>{c.intro}</p>
    <h2 id="pg-title">{c.title}</h2>
    <p className="pg-lede">{c.description}</p>
    <button type="button" className="pg-cta" onClick={onStart}>{c.start}<GlyphIcon name="arrow"/></button>
    <p className="pg-disclaimer">{c.disclaimer}</p>
   </div>
   <div className="pg-visual">
    <div className="pg-example">
      <div className="pg-example-heading"><span className="pg-symbol"><GlyphIcon name="file"/></span><span>{c.glimpse}</span><span className="pg-example-stage">{c.exampleStage}</span></div>
      <h3>{c.sampleCase}</h3><p className="pg-muted">{c.sampleLocation}</p>
      <div className="pg-example-divider"/>
      <p className="pg-small-heading">{c.evidence}</p>
      <ul className="pg-checks">{c.sampleChecks.map((label,i)=><li key={label}>
       <span className={i===2?'pg-check-pending':'pg-check-done'} aria-hidden="true">{i===2?'!':<GlyphIcon name="check"/>}</span>
       <span>{label}</span></li>)}</ul>
      <div className="pg-ai-preview"><div><GlyphIcon name="spark"/><b>{c.ai}</b></div><p>{c.sampleAdvice}</p></div>
      <div className="pg-human"><GlyphIcon name="shield"/><span>{c.officer}</span></div>
    </div>
   </div>
  </section>
  <section className="pg-workflow" aria-labelledby="pg-workflow-title">
   <div className="pg-section-intro"><h2 id="pg-workflow-title">{c.workflowTitle}</h2><p>{c.workflowSub}</p></div>
   <ol className="pg-role-list">{c.roles.map((role,i)=><li key={role.title} className="pg-role">
    <div className="pg-role-heading"><div className="pg-role-icon"><GlyphIcon name={roleGlyphs[i]}/></div><span className="pg-step">{String(i+1).padStart(2,'0')}</span></div>
    <h3>{role.title}</h3><p className="pg-role-task">{role.task}</p>
    <dl className="pg-role-detail">
     <div><dt>{c.evidenceLabel}</dt><dd>{role.evidence}</dd></div>
     <div><dt>{c.aiLabel}</dt><dd>{role.ai}</dd></div>
     <div><dt>{c.resultLabel}</dt><dd>{role.output}</dd></div>
    </dl>
   </li>)}</ol>
  </section>
  <section className="pg-trust" aria-labelledby="pg-trust-title">
   <div className="pg-section-intro"><h2 id="pg-trust-title">{c.trustTitle}</h2><p>{c.trustSub}</p></div>
   <div className="pg-trust-grid">{c.trust.map((item,i)=><article key={item.title}><div className="pg-trust-icon"><GlyphIcon name={trustGlyphs[i]}/></div><h3>{item.title}</h3><p>{item.text}</p></article>)}</div>
  </section>
  <section className="pg-try" aria-labelledby="pg-try-title">
   <div className="pg-try-text"><h2 id="pg-try-title">{c.tryTitle}</h2><p>{c.tryDescription}</p></div>
   <button type="button" className="pg-cta" onClick={onStart}>{c.start}<GlyphIcon name="arrow"/></button>
  </section>
  <p className="pg-note">{c.note}</p>
 </main>;
}
