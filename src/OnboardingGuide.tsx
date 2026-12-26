import { useEffect, useId, useRef, useState } from 'react';
import type { Language, Role } from '../server/contracts';
import './onboarding.css';

interface GuideStep {
  title: string;
  text: string;
  points: readonly string[];
}
type LocalizedSteps = Record<Language, readonly GuideStep[]>;
const welcome: Record<Language, GuideStep> = {
  hi: {
    title: 'अपनी भूमिका से शुरुआत करें',
    text: 'वरासत सहायक में काल्पनिक आवेदन तीन अधिकारियों से होकर गुजरते हैं। यह केवल प्रशिक्षण डेमो है।',
    points: [
      'आवेदन सूची में अपनी भूमिका के चरण वाले आवेदन खोलें।',
      'दूसरे चरण के आवेदन देख सकते हैं, लेकिन बदल नहीं सकते।',
    ],
  },
  en: {
    title: 'Start with your role',
    text: 'In Varasat Sahayak, synthetic training applications move through three officers. This is a training demo only.',
    points: [
      'Open applications at your own stage from the queue.',
      'You can view other stages, but cannot edit their records.',
    ],
  },
};
const checks: Record<Role, Record<Language, GuideStep>> = {
  intake: {
    hi: {
      title: 'प्रारंभिक प्रमाण जाँचें',
      text: 'नया काल्पनिक आवेदन बना सकते हैं या सूची से कोई आवेदन चुन सकते हैं।',
      points: [
        'मृत्यु प्रमाण, रिश्ते का प्रमाण और खतौनी की जाँच करें।',
        'जरूरत हो तो टिप्पणी लिखें, फिर प्रमाण सहेजें।',
      ],
    },
    en: {
      title: 'Check intake evidence',
      text: 'Create a new synthetic application or select an existing one.',
      points: [
        'Verify the death certificate, relationship proof and land record.',
        'Add a note if useful, then save the evidence.',
      ],
    },
  },
  field: {
    hi: {
      title: 'स्थल सत्यापन पूरा करें',
      text: 'प्रारंभिक जाँच पूरी होने पर आवेदन आपके चरण में आएगा।',
      points: [
        'स्थल रिपोर्ट की जाँच करके उसका प्रमाण चिह्नित करें।',
        'निरीक्षण की टिप्पणी लिखें और प्रमाण सहेजें।',
      ],
    },
    en: {
      title: 'Complete field verification',
      text: 'Applications arrive at this stage after intake checks.',
      points: [
        'Verify the field inspection report and mark its evidence checked.',
        'Record your findings in a note and save the evidence.',
      ],
    },
  },
  review: {
    hi: {
      title: 'नोटिस और आपत्तियाँ जाँचें',
      text: 'पहले की जाँच पढ़ें और सूचना तथा आपत्तियों की स्थिति की पुष्टि करें।',
      points: [
        'नोटिस जाँचें, फिर आपत्ति की सही स्थिति चुनें।',
        'सभी बदलाव सहेजें; अनसुलझी या बिना जाँची आपत्ति पर स्वीकृति नहीं मिलेगी।',
      ],
    },
    en: {
      title: 'Check notice and objections',
      text: 'Read earlier checks and confirm the notice and objection status.',
      points: [
        'Check the notice and select the correct objection status.',
        'Save all changes; unresolved or unchecked objections block approval.',
      ],
    },
  },
};
const advice: Record<Language, GuideStep> = {
  hi: {
    title: 'AI से सुझाव लें, निर्णय स्वयं करें',
    text: 'प्रमाण सहेजने के बाद AI सहायता में जाँच और सुझाव दबाएँ।',
    points: [
      'AI बची जाँचों के आधार पर सलाह देता है; वह आवेदन का निर्णय नहीं बदलता।',
      'सुझाव पढ़ें या छोड़ें। असली प्रमाण की पुष्टि अधिकारी ही करते हैं।',
    ],
  },
  en: {
    title: 'Use AI advice, make your own decision',
    text: 'After saving evidence, choose Check and suggest under AI assistance.',
    points: [
      'AI advises based on missing checks; it cannot change an application decision.',
      'Acknowledge or dismiss the advice. Officers still verify the evidence.',
    ],
  },
};
const decisions: Record<Role, Record<Language, GuideStep>> = {
  intake: {
    hi: {
      title: 'अगले अधिकारी को भेजें',
      text: 'तीनों जरूरी प्रमाण जाँचे और सहेजे होने चाहिए।',
      points: [
        'निर्णय का कारण कम से कम 5 अक्षरों में लिखें।',
        'अगले चरण में भेजें दबाएँ। कार्यवाही इतिहास में दर्ज होगी।',
      ],
    },
    en: {
      title: 'Hand off to the field officer',
      text: 'All three required checks must be complete and saved.',
      points: [
        'Enter a decision reason of at least five characters.',
        'Select Advance. The handoff is recorded in the activity history.',
      ],
    },
  },
  field: {
    hi: {
      title: 'आगे भेजें या वापस करें',
      text: 'जाँच पूरी होने पर समीक्षा के लिए भेजें; सुधार चाहिए तो वापस करें।',
      points: [
        'कारण कम से कम 5 अक्षरों में लिखें।',
        'आगे भेजें या वापस भेजें। वापस करने पर आगे के प्रमाण दोबारा जाँचे जाएँगे।',
      ],
    },
    en: {
      title: 'Advance or return',
      text: 'Send completed checks to review, or return the case for correction.',
      points: [
        'Enter a decision reason of at least five characters.',
        'Choose Advance or Return. Returning resets downstream checks.',
      ],
    },
  },
  review: {
    hi: {
      title: 'अंतिम निर्णय या सुधार के लिए वापसी',
      text: 'सारे प्रमाण और आपत्तियाँ स्पष्ट हों तो स्वीकृति संभव है।',
      points: [
        'कारण कम से कम 5 अक्षरों में लिखकर स्वीकृत, अस्वीकृत या वापस भेजें चुनें।',
        'स्वीकृति और अस्वीकृति अंतिम हैं। उसके बाद रिकॉर्ड केवल पढ़ा जा सकता है।',
      ],
    },
    en: {
      title: 'Decide or return for correction',
      text: 'Approval requires all evidence and a clear objection status.',
      points: [
        'Enter at least five characters of reasoning, then choose Approve, Reject or Return.',
        'Approval and rejection are final. The record then becomes read-only.',
      ],
    },
  },
};
export function guideSteps(role: Role, lang: Language): readonly GuideStep[] {
  return [welcome[lang], checks[role][lang], advice[lang], decisions[role][lang]];
}
export const guideStorageKey = (role: Role) => 'varasat-onboarding-v1:' + role;
const words = {
  hi: {
    help: 'काम करने की विधि',
    label: 'शुरुआती मार्गदर्शिका',
    step: 'चरण',
    of: 'का',
    back: 'पिछला',
    next: 'आगे',
    skip: 'अभी नहीं',
    done: 'काम शुरू करें',
    close: 'बंद करें',
  },
  en: {
    help: 'How to use',
    label: 'Quick start guide',
    step: 'Step',
    of: 'of',
    back: 'Back',
    next: 'Next',
    skip: 'Skip for now',
    done: 'Start working',
    close: 'Close guide',
  },
} as const;
function previouslySeen(role: Role): boolean {
  try {
    return localStorage.getItem(guideStorageKey(role)) === 'seen';
  } catch {
    return false;
  }
}
function remember(role: Role): void {
  try {
    localStorage.setItem(guideStorageKey(role), 'seen');
  } catch {
    /* browser may restrict storage */
  }
}

/** Mount this only after a successful login. The help control remains available after dismissal. */
export default function OnboardingGuide({ role, lang }: { role: Role; lang: Language }) {
  const steps = guideSteps(role, lang),
    t = words[lang],
    headingId = useId();
  const dialog = useRef<HTMLDialogElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    help = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(0),
    [open, setOpen] = useState(false);
  useEffect(() => {
    setIndex(0);
    setOpen(!previouslySeen(role));
  }, [role]);
  useEffect(() => {
    const target = dialog.current;
    if (!target) return;
    if (open && !target.open) target.showModal();
    if (!open && target.open) target.close();
  }, [open]);
  useEffect(() => {
    if (open) heading.current?.focus();
  }, [open, index]);
  const finish = () => {
    remember(role);
    setOpen(false);
    requestAnimationFrame(() => help.current?.focus());
  };
  const reopen = () => {
    setIndex(0);
    setOpen(true);
  };
  const current = steps[index] ?? steps[0];
  return (
    <div className="guide-shell">
      <button type="button" ref={help} className="guide-help" onClick={reopen}>
        <span className="guide-question" aria-hidden="true">
          ?
        </span>
        {t.help}
      </button>
      <dialog
        ref={dialog}
        className="guide-dialog"
        aria-labelledby={headingId}
        onCancel={(e) => {
          e.preventDefault();
          finish();
        }}
      >
        <div className="guide-top">
          <div className="guide-kicker">{t.label}</div>
          <button type="button" className="guide-close" aria-label={t.close} onClick={finish}>
            ×
          </button>
        </div>
        <div
          className="guide-progress"
          aria-label={t.step + ' ' + (index + 1) + ' ' + t.of + ' ' + steps.length}
        >
          <span>
            {t.step} {index + 1} {t.of} {steps.length}
          </span>
          <div className="guide-segments" aria-hidden="true">
            {steps.map((s, n) => (
              <span key={s.title} data-complete={n <= index} />
            ))}
          </div>
        </div>
        <h2 className="guide-heading" id={headingId} tabIndex={-1} ref={heading}>
          {current.title}
        </h2>
        <p className="guide-intro">{current.text}</p>
        <ol className="guide-points">
          {current.points.map((p, n) => (
            <li key={p}>
              <span className="guide-number" aria-hidden="true">
                {n + 1}
              </span>
              <span>{p}</span>
            </li>
          ))}
        </ol>
        <div className="guide-footer">
          <button type="button" className="guide-skip" onClick={finish}>
            {t.skip}
          </button>
          <div className="guide-buttons">
            {index > 0 && (
              <button
                type="button"
                className="guide-back"
                onClick={() => setIndex((n) => Math.max(0, n - 1))}
              >
                {t.back}
              </button>
            )}
            <button
              type="button"
              className="guide-primary"
              onClick={() =>
                index === steps.length - 1
                  ? finish()
                  : setIndex((n) => Math.min(steps.length - 1, n + 1))
              }
            >
              {index === steps.length - 1 ? t.done : t.next}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
