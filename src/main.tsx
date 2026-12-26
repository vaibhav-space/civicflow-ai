import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { priority, CaseSchema, Objection, type Case, type Action } from '../server/domain';
import { z } from 'zod';
import {
  RoleSchema,
  LanguageSchema,
  CaseListSchema,
  CaseDetailSchema,
  LoginResponseSchema,
  AdvisorySchema,
  ReviewResponseSchema,
  ErrorResponseSchema,
  type Role,
  type Language,
  type Advisory,
  type HistoryEvent,
  type CaseDetail,
} from '../server/contracts';
import './style.css';
import { ProjectGuide } from './ProjectGuide';
import OnboardingGuide from './OnboardingGuide';

type Lang = Language;
type Detail = CaseDetail;
type EvidenceKey = keyof Case['evidence'];
const dct = {
  hi: {
    title: 'वरासत सहायक',
    tag: 'राजस्व अधिकारी · प्रशिक्षण डेमो',
    queue: 'आवेदन सूची',
    pending: 'लंबित',
    all: 'सभी आवेदन',
    mine: 'मेरे चरण के आवेदन',
    closed: 'निस्तारित',
    help: 'AI सहायता',
    saving: 'प्रमाण सहेजें',
    reason: 'निर्णय का कारण',
    timeline: 'कार्यवाही इतिहास',
    logout: 'बाहर निकलें',
    search: 'आवेदन, खाता या गाटा खोजें',
    notes: 'अधिकारी की टिप्पणी',
    advance: 'अगले चरण में भेजें',
    return: 'वापस भेजें',
    approve: 'स्वीकृत करें',
    reject: 'अस्वीकार करें',
    login: 'प्रशिक्षण अधिकारी प्रवेश',
    pass: 'डेमो पासवर्ड',
    evidence: 'प्रमाण सूची',
    select: 'सूची से आवेदन चुनें',
    demo: 'केवल उत्तर प्रदेश का काल्पनिक प्रशिक्षण डेटा। कोई सरकारी निर्णय नहीं।',
    assist: 'जाँच और सुझाव',
    age: 'दिन लंबित',
    role: 'आपकी भूमिका',
    primary: 'अगला कदम',
    progress: 'इस चरण की जाँच',
    current: 'इस चरण में जरूरी',
    other: 'अन्य चरणों के प्रमाण',
    present: 'जाँचा गया',
    absent: 'जाँचना बाकी',
    ready: 'इस चरण के सभी जरूरी प्रमाण जाँचे गए हैं।',
    saveHint: 'बदलाव पहले सहेजें, फिर आगे बढ़ें।',
    noteHint: 'जाँच के निष्कर्ष लिखें (वैकल्पिक)।',
    reasonHint: 'कम से कम 5 अक्षरों में निर्णय का कारण लिखें।',
    readOnly:
      'यह आवेदन अभी दूसरे अधिकारी के चरण में है। आप रिकॉर्ड देख सकते हैं, पर बदल नहीं सकते।',
    completed: 'अंतिम निर्णय दर्ज है। यह रिकॉर्ड केवल पढ़ा जा सकता है।',
    advice: 'सुझाव, निर्णय नहीं। अधिकारी स्वयं प्रमाण की पुष्टि करेंगे।',
    noAdvice: 'आवेदन की प्रमाण सूची के आधार पर सुझाव लें।',
    futureHint:
      'सुझाव में सभी चरणों के बचे प्रमाण हो सकते हैं। केवल इस चरण के आवश्यक प्रमाण आगे भेजने से रोक सकते हैं।',
    savingStatus: 'बदलाव अभी सहेजे नहीं गए हैं',
    saved: 'बदलाव सुरक्षित हैं',
    dismissChanges: 'बदलाव छोड़ें',
    busy: 'कृपया प्रतीक्षा करें…',
    empty: 'कोई आवेदन नहीं मिला। फ़िल्टर बदलकर देखें।',
    priorityHigh: 'अधिक प्राथमिकता',
    priorityNormal: 'सामान्य प्राथमिकता',
    priorityExplain:
      'प्राथमिकता लंबित दिनों, इस चरण के बचे प्रमाणों और अनसुलझी आपत्तियों पर आधारित प्रशिक्षण संकेत है; यह कानूनी समय-सीमा नहीं है।',
    priorityFilter: 'अधिक प्राथमिकता के आवेदन',
    summary: 'हस्तांतरण सारांश',
    summaryHint: 'अगले अधिकारी के लिए केवल प्रशिक्षण रिकॉर्ड का सारांश। यह आधिकारिक आदेश नहीं है।',
    copy: 'सारांश कॉपी करें',
    copied: 'सारांश कॉपी हुआ',
    copyManual: 'टेक्स्ट चुना गया; अपने डिवाइस का कॉपी विकल्प इस्तेमाल करें।',
    nextIntake: 'आवेदक के तीन आवश्यक दस्तावेज़ जाँचें।',
    nextField: 'स्थल निरीक्षण की रिपोर्ट जाँचकर सहेजें।',
    nextReview: 'नोटिस और आपत्तियों की जाँच के बाद कारण दर्ज करें।',
    stageRead: 'देखने के लिए उपलब्ध',
    decision: 'अधिकारी का निर्णय',
    decisionHint: 'आगे भेजने, वापस भेजने या अंतिम निर्णय का कारण इतिहास में दर्ज होगा।',
    finalHint: 'स्वीकृति या अस्वीकृति अंतिम है। कारण जाँच लें; इसके बाद रिकॉर्ड बदला नहीं जा सकता।',
    reviewAck: 'सुझाव देखा',
    reviewDismiss: 'सुझाव छोड़ें',
    reviewed: 'सुझाव पढ़ लिया गया',
    dismissed: 'सुझाव छोड़ दिया गया',
    noHistory: 'अभी कोई कार्यवाही नहीं।',
    chooseHint: 'बाईं ओर आवेदन सूची में किसी आवेदक का नाम चुनकर उसके प्रमाण और स्थिति देखें।',
    loginHint: 'अपनी प्रशिक्षण भूमिका चुनें और डेमो पासवर्ड से प्रवेश करें।',
    returnList: 'आवेदन सूची में लौटें',
    activeRole: 'आप इस भूमिका में हैं',
    attention: 'जाँच बाकी',
    reviewedCount: 'जाँचे गए',
    reload: 'फिर से खोलें',
    loginExpired: 'सत्र समाप्त हुआ। कृपया फिर प्रवेश करें।',
  },
  en: {
    title: 'Varasat Sahayak',
    tag: 'Revenue officer · training demo',
    queue: 'Application queue',
    pending: 'Pending',
    all: 'All applications',
    mine: 'My stage',
    closed: 'Closed',
    help: 'AI assistance',
    saving: 'Save evidence',
    reason: 'Decision reason',
    timeline: 'Activity history',
    logout: 'Log out',
    search: 'Search application, khata or gata',
    notes: 'Officer notes',
    advance: 'Advance',
    return: 'Return',
    approve: 'Approve',
    reject: 'Reject',
    login: 'Training officer login',
    pass: 'Demo password',
    evidence: 'Evidence checklist',
    select: 'Select an application',
    demo: 'Synthetic Uttar Pradesh training data only. Not an official decision.',
    assist: 'Check and suggest',
    age: 'days pending',
    role: 'Officer role',
    primary: 'Next action',
    progress: 'Checks for this stage',
    current: 'Required at this stage',
    other: 'Evidence for other stages',
    present: 'Checked',
    absent: 'Not checked',
    ready: 'All evidence required at this stage is checked.',
    saveHint: 'Save your changes before moving ahead.',
    noteHint: 'Record your findings (optional).',
    reasonHint: 'Enter a decision reason of at least 5 characters.',
    readOnly: 'This application is at another officer’s stage. You can view but cannot edit it.',
    completed: 'A final decision is recorded. This application is read-only.',
    advice: 'Advice, not a decision. The officer must verify the evidence.',
    noAdvice: 'Request guidance based on the evidence checklist.',
    futureHint:
      'Suggestions may mention evidence for later stages; only current or earlier required evidence can block advancement.',
    savingStatus: 'You have unsaved changes',
    saved: 'Changes saved',
    dismissChanges: 'Discard changes',
    busy: 'Please wait…',
    empty: 'No applications match. Try another filter.',
    priorityHigh: 'Higher priority',
    priorityNormal: 'Normal priority',
    priorityExplain:
      'Priority is a training heuristic based on elapsed days, unchecked current-stage evidence and unresolved objections, not a legal deadline.',
    priorityFilter: 'Higher-priority cases',
    summary: 'Case handoff summary',
    summaryHint: 'Training record summary for the next officer only. Not an official order.',
    copy: 'Copy summary',
    copied: 'Summary copied',
    copyManual: 'Text selected; use your device’s copy command.',
    nextIntake: 'Check the three required applicant documents.',
    nextField: 'Check and save the field inspection report.',
    nextReview: 'Check notices and objections, then record your reason.',
    stageRead: 'View only',
    decision: 'Officer decision',
    decisionHint: 'The reason for advancing, returning or deciding is recorded in history.',
    finalHint:
      'Approval or rejection is final. Check your reason; the record will become read-only.',
    reviewAck: 'acknowledge',
    reviewDismiss: 'dismiss',
    reviewed: 'acknowledge',
    dismissed: 'dismiss',
    noHistory: 'No recorded activity yet.',
    chooseHint: 'Choose an applicant from the queue to see their evidence and status.',
    loginHint: 'Choose your training role and enter the demo password.',
    returnList: 'Back to application queue',
    activeRole: 'Current role',
    attention: 'Needs checking',
    reviewedCount: 'checked',
    reload: 'Open again',
    loginExpired: 'Your session expired. Please log in again.',
  },
} as const;
const st = {
  intake: ['प्रारंभिक जाँच', 'Intake'],
  field: ['स्थल सत्यापन', 'Field verification'],
  review: ['निर्णय समीक्षा', 'Decision review'],
  approved: ['स्वीकृत', 'Approved'],
  rejected: ['अस्वीकृत', 'Rejected'],
} as const;
const ev: Record<EvidenceKey, readonly [string, string]> = {
  death: ['मृत्यु प्रमाण', 'Death certificate'],
  relationship: ['रिश्ते का प्रमाण', 'Relationship proof'],
  record: ['खतौनी', 'Land record'],
  fieldReport: ['स्थल रिपोर्ट', 'Field report'],
  notice: ['सूचना और आपत्ति जाँची', 'Notice and objections checked'],
};
const stageEvidence: Record<Role, EvidenceKey[]> = {
  intake: ['death', 'relationship', 'record'],
  field: ['fieldReport'],
  review: ['notice'],
};
const order: Role[] = ['intake', 'field', 'review'];
const eventLabels: Record<string, readonly [string, string]> = {
  created: ['बनाया', 'Created'],
  assist: ['AI सुझाव', 'AI suggestion'],
  assistant_review: ['सुझाव समीक्षा', 'Suggestion review'],
  evidence: ['प्रमाण अद्यतन', 'Evidence updated'],
  decision: ['निर्णय', 'Decision'],
};
const actorNames: Record<string, readonly [string, string]> = {
  assistant: ['AI सहायक', 'AI assistant'],
  seed: ['प्रशिक्षण डेटा', 'Training seed'],
};
const reviewLabels: Record<string, readonly [string, string]> = {
  acknowledge: ['सुझाव देखा', 'Acknowledged'],
  dismiss: ['सुझाव हटाया', 'Dismissed'],
};
const isClosed = (c: Case) => c.stage === 'approved' || c.stage === 'rejected';
const age = (c: Case) => Math.max(0, Math.floor((Date.now() - Date.parse(c.created)) / 86400000));
const recordName = (value: string, lang: Lang) =>
  lang === 'hi' ? value : value.replace('काल्पनिक आवेदक', 'Synthetic applicant');
const objectionLabels = {
  unchecked: ['स्थिति अपुष्ट', 'Not confirmed'],
  none: ['कोई अनसुलझी आपत्ति नहीं', 'No unresolved objection'],
  unresolved: ['आपत्ति अनसुलझी', 'Unresolved objection'],
} as const;
const recordVillage = (value: string, lang: Lang) => {
  if (lang === 'hi') return value;
  const mapping: Record<string, string> = {
    देवपुर: 'Devpur',
    हरिपुर: 'Haripur',
    रामपुर: 'Rampur',
    सोनपुर: 'Sonpur',
  };
  const key = Object.keys(mapping).find((k) => value.includes(k));
  return key ? mapping[key] + ' (synthetic)' : value.replace('(काल्पनिक)', '(synthetic)');
};
function localError(error: string, lang: Lang) {
  if (lang === 'en') return error;
  if (/Unauthorized|Login|Invalid demo/.test(error)) return 'इस चरण के लिए अनुमति नहीं है।';
  if (error.includes('Application ID already exists')) return 'यह आवेदन संख्या पहले से मौजूद है।';
  if (error.includes('Objection status'))
    return 'स्वीकृति से पहले पुष्टि करें कि कोई आपत्ति अनसुलझी नहीं है।';
  if (error.includes('Invalid input')) return 'दर्ज की गई जानकारी की जाँच करें।';
  if (error.includes('Stale')) return 'रिकॉर्ड बदल गया है, फिर से खोलें।';
  if (/missing|Invalid action/.test(error)) return 'आवश्यक प्रमाण जाँचें और सही कार्रवाई चुनें।';
  return 'अनुरोध पूरा नहीं हुआ। फिर प्रयास करें।';
}
function eventText(e: HistoryEvent, lang: Lang): string {
  const i = lang === 'hi' ? 0 : 1;
  switch (e.kind) {
    case 'created':
      return e.detail.note === 'Synthetic demo case' && lang === 'hi'
        ? 'काल्पनिक प्रशिक्षण आवेदन'
        : e.detail.note;
    case 'assist':
      return e.detail.suggestion.summary;
    case 'assistant_review':
      return reviewLabels[e.detail.review][i];
    case 'evidence':
      return e.detail.notes;
    case 'decision':
      return st[e.detail.from][i] + ' → ' + st[e.detail.to][i] + ' · ' + e.detail.reason;
  }
}
function Icon({
  name,
}: {
  name: 'check' | 'folder' | 'spark' | 'arrow' | 'search' | 'lock' | 'clock' | 'alert';
}) {
  const paths = {
    check: 'm5 12 4 4L19 6',
    folder: 'M3 7h7l2 2h9v10H3Z',
    spark: 'm12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3Z',
    arrow: 'M5 12h14m-6-6 6 6-6 6',
    search: 'M15 15l5 5m-5-5a7 7 0 1 0-10-10 7 7 0 0 0 10 10Z',
    lock: 'M6 10h12v11H6Zm3 0V7a3 3 0 0 1 6 0v3',
    clock: 'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
    alert: 'M12 8v5m0 4h.01M10 3 2 20h20L14 3Z',
  };
  return (
    <svg
      aria-hidden="true"
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

function App() {
  const [lang, setLang] = useState<Lang>(() =>
    localStorage.getItem('language') === 'en' ? 'en' : 'hi',
  );
  const d = dct[lang],
    i = lang === 'hi' ? 0 : 1;
  const [token, setToken] = useState(sessionStorage.getItem('token') || ''),
    [role, setRole] = useState<Role>(() => {
      const r = RoleSchema.safeParse(sessionStorage.getItem('role'));
      return r.success ? r.data : 'intake';
    }),
    [password, setPassword] = useState('demo-only');
  const [entry, setEntry] = useState<'home' | 'login'>(() =>
    sessionStorage.getItem('token') ? 'login' : 'home',
  );
  const loginHeading = useRef<HTMLHeadingElement>(null);
  const [cases, setCases] = useState<Case[]>([]),
    [detail, setDetail] = useState<Detail | null>(null),
    [q, setQ] = useState(''),
    [filter, setFilter] = useState('all');
  const [reason, setReason] = useState(''),
    [suggestion, setSuggestion] = useState<Advisory | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false),
    [savedNotice, setSavedNotice] = useState(false),
    [mobileDetail, setMobileDetail] = useState(false),
    [copyStatus, setCopyStatus] = useState('');
  const [createOpen, setCreateOpen] = useState(false),
    [draft, setDraft] = useState({ id: '', name: '', village: '', gata: '', khata: '' });
  const errorRef = useRef<HTMLDivElement>(null);
  const hi = lang === 'hi';
  const queueRef = useRef<HTMLElement>(null),
    workRef = useRef<HTMLElement>(null),
    summaryRef = useRef<HTMLTextAreaElement>(null);
  const c = detail?.case,
    final = !!c && isClosed(c),
    writable = c?.stage === role;
  const openStage = RoleSchema.safeParse(c?.stage);
  const currentKeys = openStage.success ? stageEvidence[openStage.data] : [];
  const checked = currentKeys.filter((k) => c?.evidence[k]).length;
  const roleCount = cases.filter((x) => x.stage === role).length,
    pending = cases.filter((x) => !isClosed(x)).length;
  const sorted = [...cases].sort(
    (a, b) => Number(isClosed(a)) - Number(isClosed(b)) || priority(b) - priority(a),
  );
  const shown = sorted.filter(
    (x) =>
      (filter === 'all' ||
        (filter === 'mine' && x.stage === role) ||
        (filter === 'pending' && !isClosed(x)) ||
        (filter === 'closed' && isClosed(x)) ||
        (filter === 'high' && !isClosed(x) && priority(x) >= 20) ||
        x.stage === filter) &&
      [
        x.id,
        x.name,
        x.gata,
        x.khata,
        x.village,
        recordName(x.name, lang),
        recordVillage(x.village, lang),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  async function api<T>(
    path: string,
    schema: z.ZodType<T, z.ZodTypeDef, unknown>,
    method = 'GET',
    data?: unknown,
  ): Promise<T> {
    const response = await fetch('/api' + path, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    const payload: unknown = await response.json().catch(() => ({}));
    if (response.status === 401 && path !== '/login') {
      sessionStorage.removeItem('token');
      setToken('');
      setEntry('login');
      setDetail(null);
      setDirty(false);
      throw Error(d.loginExpired);
    }
    if (!response.ok) {
      const result = ErrorResponseSchema.safeParse(payload);
      throw Error(result.success ? result.data.error : 'Request failed');
    }
    return schema.parse(payload);
  }
  async function refresh(id?: string) {
    setCases(await api('/cases', CaseListSchema));
    if (id) setDetail(await api('/cases/' + id, CaseDetailSchema));
  }
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    if (dirty || (createOpen && Object.values(draft).some(Boolean)))
      window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, createOpen, draft]);
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
  useEffect(() => {
    if (!token && entry === 'login') loginHeading.current?.focus();
  }, [entry, token]);
  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem('language', lang);
  }, [lang]);
  useEffect(() => {
    if (token) refresh().catch((e) => setError(localError(e.message, lang)));
  }, [token]);
  useEffect(() => {
    if (mobileDetail && detail && window.matchMedia('(max-width:760px)').matches) {
      workRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      workRef.current?.focus({ preventScroll: true });
    }
  }, [mobileDetail, detail?.case.id]);
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(localError(e instanceof Error ? e.message : 'Request failed', lang));
    } finally {
      setBusy(false);
    }
  }
  function select(id: string) {
    setCreateOpen(false);
    setCopyStatus('');
    setSuggestion(null);
    setReason('');
    setDirty(false);
    setSavedNotice(false);
    run(async () => {
      setDetail(await api('/cases/' + id, CaseDetailSchema));
      setMobileDetail(true);
    });
  }
  function setEvidence(key: EvidenceKey, value: boolean) {
    if (!detail || !c) return;
    setSuggestion(null);
    setDirty(true);
    setSavedNotice(false);
    setDetail({
      ...detail,
      case: {
        ...c,
        evidence: { ...c.evidence, [key]: value },
        objection: key === 'notice' && !value ? 'unchecked' : c.objection,
      },
    });
  }
  function editObjection(objection: Case['objection']) {
    if (!detail || !c) return;
    setDirty(true);
    setSavedNotice(false);
    setSuggestion(null);
    setDetail({ ...detail, case: { ...c, objection } });
  }
  function editNotes(notes: string) {
    if (!detail || !c) return;
    setDirty(true);
    setSavedNotice(false);
    setSuggestion(null);
    setDetail({ ...detail, case: { ...c, notes } });
  }
  const canMove = (a: Action) =>
    !!c &&
    (!['advance', 'approve'].includes(a) ||
      (c.stage === 'intake'
        ? stageEvidence.intake.every((k) => c.evidence[k])
        : c.stage === 'field'
          ? [...stageEvidence.intake, ...stageEvidence.field].every((k) => c.evidence[k])
          : Object.values(c.evidence).every(Boolean) && c.objection === 'none'));
  const step = final ? 3 : openStage.success ? order.indexOf(openStage.data) : 0;
  const decisionActions: Action[] =
    c?.stage === 'intake'
      ? ['advance']
      : c?.stage === 'field'
        ? ['advance', 'return']
        : ['approve', 'return', 'reject'];
  const summary = c
    ? [
        d.demo,
        d.summaryHint,
        c.id + ' | ' + recordName(c.name, lang),
        recordVillage(c.village, lang) +
          ' | ' +
          (lang === 'hi' ? 'गाटा' : 'Gata') +
          ' ' +
          c.gata +
          ' | ' +
          (lang === 'hi' ? 'खाता' : 'Khata') +
          ' ' +
          c.khata,
        st[c.stage][i],
        d.evidence + ':',
        ...(Object.keys(ev) as EvidenceKey[]).map(
          (k) => '- ' + ev[k][i] + ': ' + (c.evidence[k] ? d.present : d.absent),
        ),
        (hi ? 'आपत्ति की स्थिति' : 'Objection status') + ': ' + objectionLabels[c.objection][i],
        d.notes + ': ' + c.notes,
        ...(detail?.events
          .filter((e) => e.kind === 'decision')
          .slice(0, 1)
          .map((e) => d.decision + ': ' + st[e.detail.to][i] + ' — ' + e.detail.reason) || []),
      ].join('\n')
    : '';
  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopyStatus(d.copied);
    } catch {
      summaryRef.current?.focus();
      summaryRef.current?.select();
      setCopyStatus(d.copyManual);
    }
  }
  function evidenceItem(k: EvidenceKey, isCurrent: boolean) {
    if (!c) return null;
    const done = c.evidence[k];
    return (
      <label
        className={'evidence-row ' + (done ? 'is-done' : '') + (!isCurrent ? ' is-other' : '')}
        key={k}
      >
        <input
          disabled={final || busy || !writable || !isCurrent}
          type="checkbox"
          checked={done}
          onChange={(e) => setEvidence(k, e.target.checked)}
        />
        <span>{ev[k][i]}</span>
        <span className={'evidence-state ' + (done ? 'done' : '')}>
          {done ? d.present : d.absent}
        </span>
      </label>
    );
  }

  return (
    <>
      <header>
        <div className="brand">
          <span className="mark" aria-hidden="true">
            {lang === 'hi' ? 'व' : 'V'}
          </span>
          <div>
            <h1>{d.title}</h1>
            <small>{d.tag}</small>
          </div>
        </div>
        <div className="controls header-controls">
          {token && (
            <span className="rolechip">
              <small>{d.activeRole}</small>
              <b>{st[role][i]}</b>
            </span>
          )}
          <select
            className="language"
            aria-label="Language"
            disabled={busy}
            value={lang}
            onChange={(e) => {
              setLang(LanguageSchema.parse(e.target.value));
              setSuggestion(null);
            }}
          >
            <option value="hi">हिंदी</option>
            <option value="en">English</option>
          </select>
          {token && <OnboardingGuide role={role} lang={lang} />}
          {token && (
            <button
              disabled={busy || dirty || createOpen}
              className="logout"
              onClick={() => {
                sessionStorage.removeItem('token');
                sessionStorage.removeItem('role');
                setToken('');
                setDetail(null);
                setMobileDetail(false);
                setCreateOpen(false);
                setSuggestion(null);
              }}
            >
              {d.logout}
            </button>
          )}
        </div>
      </header>
      <div className="notice">
        <Icon name="alert" />
        <span>{d.demo}</span>
        {busy && (
          <span className="working">
            <span className="spinner" aria-hidden="true" />
            {d.busy}
          </span>
        )}
      </div>
      {error && (!token || !c || createOpen) && (
        <div ref={errorRef} tabIndex={-1} role="alert" className="error">
          <Icon name="alert" />
          {error}
        </div>
      )}
      <div className="sr-only" role="status" aria-live="polite">
        {busy ? d.busy : savedNotice ? d.saved : ''}
      </div>
      {!token ? (
        entry === 'home' ? (
          <ProjectGuide
            lang={lang}
            onStart={() => {
              setError('');
              setEntry('login');
            }}
          />
        ) : (
          <main className="login">
            <div className="login-sign">
              <Icon name="folder" />
            </div>
            <h2 ref={loginHeading} tabIndex={-1}>
              {d.login}
            </h2>
            <p className="subtle">{d.loginHint}</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  const r = await api('/login', LoginResponseSchema, 'POST', { password, role });
                  sessionStorage.setItem('token', r.token);
                  sessionStorage.setItem('role', role);
                  setToken(r.token);
                });
              }}
            >
              <label>
                {d.role}
                <select value={role} onChange={(e) => setRole(RoleSchema.parse(e.target.value))}>
                  {order.map((k) => (
                    <option key={k} value={k}>
                      {st[k][i]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {d.pass}
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <button className="primary full" disabled={busy}>
                {busy ? d.busy : d.login}
                <Icon name="arrow" />
              </button>
            </form>
            <button
              className="text-button"
              onClick={() => {
                setError('');
                setEntry('home');
              }}
            >
              {hi ? 'परिचय पर लौटें' : 'Back to overview'}
            </button>
          </main>
        )
      ) : (
        <main className="layout" aria-busy={busy}>
          <aside
            className={mobileDetail ? 'queue-panel mobile-hidden' : 'queue-panel'}
            ref={queueRef}
            tabIndex={-1}
          >
            <div className="queue-heading">
              <h2>{d.queue}</h2>
              <span className="count">{cases.length}</span>
            </div>
            {role === 'intake' && (
              <button
                className="primary full create-toggle"
                disabled={busy || dirty}
                onClick={() => {
                  setCreateOpen(!createOpen);
                  setError('');
                }}
              >
                {createOpen
                  ? hi
                    ? 'रद्द करें'
                    : 'Cancel'
                  : hi
                    ? 'नया प्रशिक्षण आवेदन'
                    : 'New training case'}
              </button>
            )}
            {createOpen && (
              <form
                className="create-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(async () => {
                    const created = await api('/cases', CaseSchema, 'POST', draft);
                    setDraft({ id: '', name: '', village: '', gata: '', khata: '' });
                    setCreateOpen(false);
                    setFilter('all');
                    setQ('');
                    setSuggestion(null);
                    setReason('');
                    setDirty(false);
                    setSavedNotice(false);
                    await refresh(created.id);
                    setMobileDetail(true);
                  });
                }}
              >
                <p className="subtle">
                  {hi
                    ? 'केवल काल्पनिक नाम और भूमि विवरण दर्ज करें। कोई वास्तविक नागरिक जानकारी नहीं।'
                    : 'Enter fictional labels and parcel details only. No real citizen information.'}
                </p>
                <label>
                  {hi ? 'आवेदन संख्या' : 'Application ID'}
                  <input
                    required
                    pattern="VR-[0-9]{4,8}"
                    placeholder="VR-1234"
                    maxLength={11}
                    value={draft.id}
                    onChange={(e) => setDraft({ ...draft, id: e.target.value.toUpperCase() })}
                  />
                </label>
                <label>
                  {hi ? 'काल्पनिक आवेदक का नाम' : 'Synthetic applicant label'}
                  <input
                    required
                    maxLength={80}
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  />
                </label>
                <label>
                  {hi ? 'काल्पनिक ग्राम का नाम' : 'Synthetic village label'}
                  <input
                    required
                    maxLength={80}
                    value={draft.village}
                    onChange={(e) => setDraft({ ...draft, village: e.target.value })}
                  />
                </label>
                <div className="form-pair">
                  <label>
                    {hi ? 'गाटा संख्या' : 'Gata number'}
                    <input
                      required
                      pattern="[0-9]{1,10}(/[0-9]{1,5})?"
                      maxLength={16}
                      inputMode="text"
                      value={draft.gata}
                      onChange={(e) => setDraft({ ...draft, gata: e.target.value })}
                    />
                  </label>
                  <label>
                    {hi ? 'खाता संख्या' : 'Khata number'}
                    <input
                      required
                      pattern="[0-9]{1,10}"
                      inputMode="numeric"
                      maxLength={10}
                      value={draft.khata}
                      onChange={(e) => setDraft({ ...draft, khata: e.target.value })}
                    />
                  </label>
                </div>
                <button disabled={busy} className="primary full">
                  {hi ? 'प्रशिक्षण आवेदन बनाएँ' : 'Create training case'}
                </button>
              </form>
            )}
            <div className="queue-counts">
              <button
                className={filter === 'mine' ? 'metric active' : 'metric'}
                onClick={() => setFilter('mine')}
              >
                <strong>{roleCount}</strong>
                <span>{d.mine}</span>
              </button>
              <button
                className={filter === 'pending' ? 'metric active' : 'metric'}
                onClick={() => setFilter('pending')}
              >
                <strong>{pending}</strong>
                <span>{d.pending}</span>
              </button>
              <button
                className={filter === 'closed' ? 'metric active' : 'metric'}
                onClick={() => setFilter('closed')}
              >
                <strong>{cases.length - pending}</strong>
                <span>{d.closed}</span>
              </button>
            </div>
            <label className="search">
              <Icon name="search" />
              <input
                aria-label={d.search}
                placeholder={d.search}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
            <select
              aria-label={lang === 'hi' ? 'चरण चुनें' : 'Stage filter'}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">{d.all}</option>
              <option value="mine">{d.mine}</option>
              <option value="pending">{d.pending}</option>
              <option value="closed">{d.closed}</option>
              <option value="high">{d.priorityFilter}</option>
              {Object.entries(st).map(([k, v]) => (
                <option key={k} value={k}>
                  {v[i]}
                </option>
              ))}
            </select>
            <p className="queue-help">{d.priorityExplain}</p>
            <p className="queue-result" aria-live="polite">
              {shown.length} / {cases.length} {hi ? 'आवेदन दिखाई दे रहे हैं' : 'applications shown'}
            </p>
            <div className="queue">
              {shown.map((x) => (
                <button
                  key={x.id}
                  disabled={busy || dirty || createOpen}
                  aria-pressed={x.id === c?.id}
                  className={'case ' + (x.id === c?.id ? 'selected' : '')}
                  onClick={() => select(x.id)}
                >
                  <span className="case-top">
                    <b>{x.id}</b>
                    <span className={'pill ' + x.stage}>{st[x.stage][i]}</span>
                  </span>
                  <span className="case-name">{recordName(x.name, lang)}</span>
                  <small>{recordVillage(x.village, lang)}</small>
                  {!isClosed(x) && (
                    <span className="case-meta">
                      <span>
                        <Icon name="clock" />
                        {age(x)} {lang === 'en' && age(x) === 1 ? 'day pending' : d.age}
                      </span>
                      <span className={priority(x) >= 20 ? 'priority high' : 'priority'}>
                        {priority(x) >= 20 ? d.priorityHigh : d.priorityNormal}
                      </span>
                    </span>
                  )}
                  {isClosed(x) && (
                    <span className="case-meta">
                      <span className="done">
                        <Icon name="check" />
                        {d.closed}
                      </span>
                    </span>
                  )}
                </button>
              ))}
            </div>
            {!shown.length && <p className="queue-empty">{busy ? d.busy : d.empty}</p>}
          </aside>
          <section
            ref={workRef}
            tabIndex={-1}
            className={'workbench ' + (!mobileDetail ? 'mobile-hidden' : '')}
          >
            {!c ? (
              <div className="empty">
                <span className="empty-visual">
                  <Icon name="folder" />
                </span>
                <h2>{d.select}</h2>
                <p>{d.chooseHint}</p>
              </div>
            ) : (
              <>
                <button
                  className="mobile-back"
                  disabled={dirty || busy}
                  onClick={() => {
                    setMobileDetail(false);
                    requestAnimationFrame(() => {
                      queueRef.current?.scrollIntoView({ block: 'start' });
                      queueRef.current?.focus({ preventScroll: true });
                    });
                  }}
                >
                  <span aria-hidden="true">←</span> {d.returnList}
                </button>
                {error && !createOpen && (
                  <div ref={errorRef} tabIndex={-1} role="alert" className="error error-local">
                    <Icon name="alert" />
                    {error}
                  </div>
                )}
                {!shown.some((x) => x.id === c.id) && (
                  <p className="status-inline attention">
                    <Icon name="alert" />
                    {hi
                      ? 'खुला आवेदन वर्तमान फ़िल्टर से बाहर है।'
                      : 'The open application is outside the current filter.'}
                  </p>
                )}
                <div className="panel case-header">
                  <div className="row">
                    <div className="case-identity">
                      <span className="eyebrow">{c.id}</span>
                      <span className="mobile-role">
                        {d.activeRole}: {st[role][i]}
                      </span>
                      <h2>{recordName(c.name, lang)}</h2>
                    </div>
                    <span className={'pill ' + c.stage}>{st[c.stage][i]}</span>
                  </div>
                  <dl className="record-facts">
                    <div>
                      <dt>{lang === 'hi' ? 'ग्राम' : 'Village'}</dt>
                      <dd>{recordVillage(c.village, lang)}</dd>
                    </div>
                    <div>
                      <dt>{lang === 'hi' ? 'गाटा संख्या' : 'Gata number'}</dt>
                      <dd>{c.gata}</dd>
                    </div>
                    <div>
                      <dt>{lang === 'hi' ? 'खाता संख्या' : 'Khata number'}</dt>
                      <dd>{c.khata}</dd>
                    </div>
                  </dl>
                  <ol
                    className="steps"
                    aria-label={lang === 'hi' ? 'आवेदन के चरण' : 'Application stages'}
                  >
                    {order.map((k, n) => (
                      <li
                        key={k}
                        aria-current={step === n ? 'step' : undefined}
                        className={step === n ? 'active' : step > n ? 'complete' : 'future'}
                      >
                        <span className="step-number">
                          {step > n ? <Icon name="check" /> : n + 1}
                        </span>
                        <span>{st[k][i]}</span>
                      </li>
                    ))}
                  </ol>
                  <div className={'next-card ' + (final ? 'final' : !writable ? 'read-only' : '')}>
                    <Icon name={final ? 'lock' : !writable ? 'lock' : 'arrow'} />
                    <div>
                      <strong>
                        {final ? st[c.stage][i] : !writable ? d.stageRead : d.primary}
                      </strong>
                      <p>
                        {final
                          ? d.completed
                          : !writable
                            ? d.readOnly
                            : c.stage === 'intake'
                              ? d.nextIntake
                              : c.stage === 'field'
                                ? d.nextField
                                : d.nextReview}
                      </p>
                    </div>
                  </div>
                </div>
                <nav className="case-nav" aria-label={hi ? 'आवेदन अनुभाग' : 'Case sections'}>
                  <a href="#case-evidence">{d.evidence}</a>
                  {!final && <a href="#case-ai">{d.help}</a>}
                  {writable && !final && <a href="#case-decision">{d.decision}</a>}
                  <a href="#case-history">{d.timeline}</a>
                </nav>
                <div id="case-evidence" className="panel evidence-panel">
                  <div className="panel-heading">
                    <h3>{d.evidence}</h3>
                    {!final && (
                      <span className="progress-count">
                        {checked}/{currentKeys.length} {d.reviewedCount}
                      </span>
                    )}
                  </div>
                  {!final && (
                    <>
                      <div
                        className="progress-track"
                        role="progressbar"
                        aria-label={d.progress}
                        aria-valuemin={0}
                        aria-valuemax={currentKeys.length}
                        aria-valuenow={checked}
                      >
                        <span
                          style={{
                            width: currentKeys.length
                              ? (100 * checked) / currentKeys.length + '%'
                              : '0%',
                          }}
                        />
                      </div>
                      <p className="section-caption">{d.current}</p>
                      <div className="checks">{currentKeys.map((k) => evidenceItem(k, true))}</div>
                    </>
                  )}
                  {!final && (
                    <p
                      className={
                        'status-inline ' + (checked === currentKeys.length ? 'good' : 'attention')
                      }
                    >
                      <Icon name={checked === currentKeys.length ? 'check' : 'alert'} />
                      {checked === currentKeys.length
                        ? d.ready
                        : d.attention +
                          ': ' +
                          currentKeys
                            .filter((k) => !c.evidence[k])
                            .map((k) => ev[k][i])
                            .join(', ')}
                    </p>
                  )}
                  <details className="other-evidence" open={final}>
                    <summary>
                      {final ? d.evidence : d.other}{' '}
                      <span>({Object.keys(ev).length - currentKeys.length})</span>
                    </summary>
                    <div className="checks">
                      {(Object.keys(ev) as EvidenceKey[])
                        .filter((k) => !currentKeys.includes(k))
                        .map((k) => evidenceItem(k, false))}
                    </div>
                  </details>
                  {(c.stage === 'review' || final) && (
                    <label className="field-label">
                      {hi ? 'आपत्ति की स्थिति' : 'Objection status'}
                      <select
                        disabled={final || busy || !writable || !c.evidence.notice}
                        value={c.objection}
                        onChange={(e) => editObjection(Objection.parse(e.target.value))}
                      >
                        {Object.entries(objectionLabels).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v[i]}
                          </option>
                        ))}
                      </select>
                      {!final && c.objection !== 'none' && (
                        <small>
                          {hi
                            ? 'स्वीकृति तभी संभव है जब सूचना जाँची जाए और कोई अनसुलझी आपत्ति न हो।'
                            : 'Approval requires checked notice and confirmation that no objection remains unresolved.'}
                        </small>
                      )}
                    </label>
                  )}
                  <label className="field-label">
                    {d.notes}
                    <textarea
                      maxLength={1000}
                      aria-describedby="notes-help"
                      disabled={final || busy || !writable}
                      value={c.notes}
                      onChange={(e) => editNotes(e.target.value)}
                    />
                    <small id="notes-help">
                      {d.noteHint} <span className="character-count">{c.notes.length}/1000</span>
                    </small>
                  </label>
                  {!final && writable && (
                    <div className="save-row">
                      {dirty && (
                        <span className="status-inline attention">
                          <Icon name="alert" />
                          {d.savingStatus}
                        </span>
                      )}
                      {savedNotice && !dirty && (
                        <span className="status-inline good">
                          <Icon name="check" />
                          {d.saved}
                        </span>
                      )}
                      <button
                        className="primary"
                        disabled={final || busy || !writable || !dirty}
                        onClick={() =>
                          run(async () => {
                            await api('/cases/' + c.id, CaseSchema, 'PATCH', {
                              version: c.version,
                              evidence: c.evidence,
                              objection: c.objection,
                              notes: c.notes,
                            });
                            await refresh(c.id);
                            setDirty(false);
                            setSavedNotice(true);
                          })
                        }
                      >
                        {d.saving}
                      </button>
                      {dirty && (
                        <button
                          className="secondary"
                          disabled={busy}
                          onClick={() =>
                            run(async () => {
                              await refresh(c.id);
                              setDirty(false);
                              setSavedNotice(false);
                            })
                          }
                        >
                          {d.dismissChanges}
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {!final && (
                  <div id="case-ai" className="panel ai">
                    <div className="panel-heading">
                      <div className="section-title">
                        <span className="ai-icon">
                          <Icon name="spark" />
                        </span>
                        <h3>{d.help}</h3>
                      </div>
                      <span className="pill advisory">
                        {lang === 'hi' ? 'सलाह मात्र' : 'Advisory only'}
                      </span>
                    </div>
                    <p className="subtle">{d.advice}</p>
                    <p className="subtle ai-future-hint">{d.futureHint}</p>
                    {!suggestion && <p className="subtle">{d.noAdvice}</p>}
                    <button
                      className="secondary"
                      disabled={busy || final || dirty || !writable}
                      onClick={() =>
                        run(async () => {
                          setSuggestion(
                            await api('/cases/' + c.id + '/assist', AdvisorySchema, 'POST', {
                              lang,
                              version: c.version,
                            }),
                          );
                          await refresh(c.id);
                        })
                      }
                    >
                      <Icon name="spark" />
                      {d.assist}
                    </button>
                    {suggestion && (
                      <div className="suggestion">
                        <span className="mode-label">
                          {suggestion.mode === 'llm'
                            ? lang === 'hi'
                              ? 'वास्तविक मॉडल'
                              : 'Live model'
                            : lang === 'hi'
                              ? 'नियम-आधारित डेमो'
                              : 'Rule-based demo'}{' '}
                          ({suggestion.mode})
                          {suggestion.provider && (
                            <>
                              {' '}
                              · {suggestion.provider}/{suggestion.model}
                            </>
                          )}
                        </span>
                        <p>{suggestion.suggestion.summary}</p>
                        <ul>
                          {suggestion.suggestion.next.map((s, n) => (
                            <li key={n}>{s}</li>
                          ))}
                        </ul>
                        {!suggestion.review ? (
                          <div className="controls">
                            <button
                              className="secondary"
                              disabled={busy}
                              onClick={() =>
                                run(async () => {
                                  const r = await api(
                                    '/cases/' + c.id + '/assist/review',
                                    ReviewResponseSchema,
                                    'POST',
                                    { lang, choice: 'acknowledge', version: c.version },
                                  );
                                  setSuggestion({ ...suggestion, review: r.review });
                                  await refresh(c.id);
                                })
                              }
                            >
                              <Icon name="check" />
                              {d.reviewAck}
                            </button>
                            <button
                              className="text-button"
                              disabled={busy}
                              onClick={() =>
                                run(async () => {
                                  const r = await api(
                                    '/cases/' + c.id + '/assist/review',
                                    ReviewResponseSchema,
                                    'POST',
                                    { lang, choice: 'dismiss', version: c.version },
                                  );
                                  setSuggestion({ ...suggestion, review: r.review });
                                  await refresh(c.id);
                                })
                              }
                            >
                              {d.reviewDismiss}
                            </button>
                          </div>
                        ) : (
                          <small className="status-inline good">
                            <Icon name="check" />
                            {suggestion.review === 'acknowledge' ? d.reviewAck : d.dismissed}
                          </small>
                        )}
                      </div>
                    )}
                  </div>
                )}
                {!final && writable && (
                  <div id="case-decision" className="panel decision-panel">
                    <div className="panel-heading">
                      <h3>{d.decision}</h3>
                      <span className="pill advisory">
                        {lang === 'hi' ? 'केवल अधिकारी' : 'Officer only'}
                      </span>
                    </div>
                    <p className="subtle">{c.stage === 'review' ? d.finalHint : d.decisionHint}</p>
                    <label className="field-label">
                      {d.reason}
                      <textarea
                        maxLength={600}
                        aria-describedby="reason-help"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                      />
                      <small id="reason-help">
                        {d.reasonHint} <span className="character-count">{reason.length}/600</span>
                      </small>
                    </label>
                    {dirty && (
                      <p className="status-inline attention">
                        <Icon name="alert" />
                        {d.saveHint}
                      </p>
                    )}
                    {!canMove(c.stage === 'review' ? 'approve' : 'advance') && (
                      <p className="status-inline attention">
                        <Icon name="alert" />
                        {hi
                          ? 'अगला चरण या स्वीकृति के लिए आवश्यक जाँच पूरी करें।'
                          : 'Complete required checks before advancing or approving.'}
                      </p>
                    )}
                    {c.stage !== 'intake' && (
                      <p className="subtle">
                        {hi
                          ? 'वापस भेजने पर संबंधित अगले चरणों के प्रमाण दोबारा जाँचे जाएँगे।'
                          : 'Returning resets downstream verification so the next officer must check it again.'}
                      </p>
                    )}
                    <div className="controls actions">
                      {decisionActions.map((a) => (
                        <button
                          key={a}
                          className={
                            a === 'reject' ? 'danger' : a === 'return' ? 'secondary' : 'primary'
                          }
                          disabled={busy || dirty || reason.trim().length < 5 || !canMove(a)}
                          onClick={() =>
                            run(async () => {
                              await api('/cases/' + c.id + '/decision', CaseSchema, 'POST', {
                                action: a,
                                reason,
                                version: c.version,
                              });
                              setReason('');
                              setSuggestion(null);
                              setSavedNotice(false);
                              await refresh(c.id);
                            })
                          }
                        >
                          {d[a]}
                          {['advance', 'approve'].includes(a) && <Icon name="arrow" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <details className="panel summary-panel">
                  <summary>{d.summary}</summary>
                  <p className="subtle">{d.summaryHint}</p>
                  <textarea
                    ref={summaryRef}
                    aria-label={d.summary}
                    value={summary}
                    readOnly
                    rows={8}
                  />
                  <button className="secondary" onClick={() => void copySummary()}>
                    {d.copy}
                  </button>
                  {copyStatus && (
                    <p role="status" className="status-inline good">
                      {copyStatus}
                    </p>
                  )}
                </details>
                <div id="case-history" className="panel history-panel">
                  <div className="panel-heading">
                    <h3>{d.timeline}</h3>
                    <span className="count">{detail?.events.length || 0}</span>
                  </div>
                  {!detail?.events.length && <p className="subtle">{d.noHistory}</p>}
                  {detail?.events.map((e) => (
                    <article className={'event ' + e.kind} key={e.id}>
                      <span className="event-dot">
                        <Icon
                          name={
                            e.kind === 'decision'
                              ? 'check'
                              : e.kind === 'assist'
                                ? 'spark'
                                : 'clock'
                          }
                        />
                      </span>
                      <div>
                        <div className="event-top">
                          <b>{eventLabels[e.kind]?.[i] || e.kind}</b>
                          <small>
                            {new Date(e.created).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN')}
                          </small>
                        </div>
                        <small>
                          {e.actor.startsWith('demo-')
                            ? st[e.actor.slice(5) as keyof typeof st]?.[i] || e.actor
                            : actorNames[e.actor]?.[i] || e.actor}
                        </small>
                        <p>{eventText(e, lang)}</p>
                        {(e.kind === 'decision' || e.kind === 'evidence') &&
                          e.detail.objectionBefore !== undefined &&
                          e.detail.objectionAfter !== undefined &&
                          e.detail.objectionBefore !== e.detail.objectionAfter && (
                            <small>
                              {hi ? 'आपत्ति की स्थिति' : 'Objection status'}:{' '}
                              {objectionLabels[e.detail.objectionBefore][i]} →{' '}
                              {objectionLabels[e.detail.objectionAfter][i]}
                            </small>
                          )}
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>
        </main>
      )}
    </>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
