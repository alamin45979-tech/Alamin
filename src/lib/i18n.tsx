import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Globe } from 'lucide-react';

export type AppLanguage = 'en' | 'bn';

const STORAGE_KEY = 'institute_portal_lang';

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  tx: (en: string, bn: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'bn' || saved === 'en') return saved;
  } catch {
    // Ignore storage restriction
  }
  return 'en';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(readInitialLanguage);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage restriction
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'bn' : 'en');
  }, [lang, setLang]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const tx = useCallback((en: string, bn: string) => (lang === 'bn' ? bn : en), [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, tx }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}

export const LanguageToggle: React.FC<{
  variant?: 'light' | 'header';
}> = ({ variant = 'light' }) => {
  const { lang, setLang } = useLanguage();

  if (variant === 'header') {
    return (
      <div
        role="group"
        aria-label="Language switcher"
        className="inline-flex items-center p-0.5 rounded-lg bg-white/15 border border-white/20 shrink-0"
      >
        <Globe className="w-3.5 h-3.5 text-white/85 ml-1.5 mr-1 hidden sm:block shrink-0" />
        <button
          type="button"
          onClick={() => setLang('en')}
          className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            lang === 'en' ? 'bg-white text-[#0f1f3d]' : 'text-white/90 hover:text-white'
          }`}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => setLang('bn')}
          className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            lang === 'bn' ? 'bg-white text-[#0f1f3d]' : 'text-white/90 hover:text-white'
          }`}
        >
          বাংলা
        </button>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className="inline-flex items-center p-0.5 rounded-lg bg-[#eff6ff] border border-[#dbeafe] shrink-0"
    >
      <Globe className="w-3.5 h-3.5 text-[#2563eb] ml-1.5 mr-1 shrink-0" />
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
          lang === 'en'
            ? 'bg-white text-[#1e3a8a] shadow-sm border border-[#bfdbfe]/70'
            : 'text-slate-600 hover:text-[#0f172a]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('bn')}
        className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
          lang === 'bn'
            ? 'bg-white text-[#1e3a8a] shadow-sm border border-[#bfdbfe]/70'
            : 'text-slate-600 hover:text-[#0f172a]'
        }`}
      >
        বাংলা
      </button>
    </div>
  );
};

export const SIDEBAR_SECTION_BN: Record<string, string> = {
  Maintenance: 'সেটিংস ও রক্ষণাবেক্ষণ',
  'Academic Operations': 'একাডেমিক কার্যক্রম',
  'Accounts & Utilities': 'হিসাব ও ইউটিলিটি',
  Administration: 'প্রশাসন',
};

export const SIDEBAR_GROUP_BN: Record<string, string> = {
  'grp-master-settings': 'মাস্টার সেটিংস',
  'grp-students': 'শিক্ষার্থী ব্যবস্থাপনা',
  'grp-hr': 'শিক্ষক ও স্টাফ (HR)',
  'grp-exams': 'পরীক্ষা ও ফলাফল',
  'grp-fees': 'ফি ব্যবস্থাপনা',
  'grp-accounts': 'সাধারণ হিসাব (Accounts)',
  'grp-routine': 'রুটিন ব্যবস্থাপনা',
  'grp-layout': 'কার্ড ও সনদপত্র',
  'grp-messages': 'মেসেজ ও নোটিফিকেশন',
  'grp-admin': 'ইউজার ও পোর্টাল',
};

export const SIDEBAR_ITEM_BN: Record<string, string> = {
  'nav-class-setup': 'শ্রেণি সেটআপ (Class Setup)',
  'nav-class-mapping': 'ম্যাপিং (Mapping)',
  'nav-subject-setup': 'বিষয় সেটআপ (Subject Setup)',
  'nav-subjects': 'বিষয়সমূহ (Subjects)',
  'nav-subject-configure': 'কনফিগার (Configure)',
  'nav-fourth-subject': '৪র্থ বিষয় (4th Subject)',
  'nav-fourth-subject-assign': 'নির্ধারণ (Assign)',
  'nav-irregular-subject': 'অনিয়মিত বিষয় (Irregular Subject Assign)',
  'nav-irregular-assign': 'নির্ধারণ (Assign)',
  'nav-irregular-update': 'আপডেট (Update)',
  'nav-calendar': 'একাডেমিক ক্যালেন্ডার',
  'nav-institute-setup': 'প্রতিষ্ঠান সেটআপ (Institute Setup)',
  'nav-institute-profile': 'বেসিক সেটআপ (Basic Setup)',
  'nav-startup': 'স্টার্টআপ (Startup)',
  'nav-general-config': 'সাধারণ কনফিগারেশন (General Configuration)',
  'nav-stu-enroll': 'শিক্ষার্থী ভর্তি',
  'nav-stu-list': 'শিক্ষার্থী তালিকা ও সারসংক্ষেপ',
  'nav-stu-att': 'দৈনিক হাজিরা নিন',
  'nav-stu-att-rep': 'হাজিরা রিপোর্ট',
  'nav-stu-leave': 'ছুটি ব্যবস্থাপনা',
  'nav-stu-promo': 'শ্রেণি উত্তীর্ণ (Promotion)',
  'nav-hr-enroll': 'স্টাফ তালিকা ও নিয়োগ',
  'nav-hr-assign': 'বিষয় ও শ্রেণি শিক্ষক বণ্টন',
  'nav-hr-att': 'স্টাফ হাজিরা ও ছুটি',
  'nav-hr-payroll': 'বেতন ও পে-স্লিপ',
  'nav-exam-setup': 'পরীক্ষা ও গ্রেডিং সেটআপ',
  'nav-exam-marks': 'নম্বর ইনপুট ও প্রসেস',
  'nav-exam-reports': 'মার্কশিট ও টেবুলেশন',
  'nav-fee-setup': 'ফি ম্যাপিং ও ছাড় (Waiver)',
  'nav-fee-collect': 'দ্রুত ফি আদায় ও রসিদ',
  'nav-acc-voucher': 'ভাউচার ও ফান্ড ট্রান্সফার',
  'nav-acc-reports': 'ব্যালেন্স শীট ও ক্যাশ ফ্লো',
  'nav-routine-class': 'ক্লাস ও পরীক্ষার রুটিন',
  'nav-layout-cards': 'আইডি কার্ড, প্রবেশপত্র ও টিসি',
  'nav-msg-sms': 'এসএমএস ও টেমপ্লেট',
  'nav-portal-users': 'পোর্টাল ইউজার ও অনুমতি',
  'nav-online-adm': 'অনলাইন ভর্তি',
  'nav-subscription': 'সাবস্ক্রিপশন ও বিলিং',
};

export const MODULE_LABEL_BN: Record<string, string> = {
  dashboard: 'ড্যাশবোর্ড ও বিশ্লেষণ',
  settings: 'মাস্টার সেটিংস',
  students: 'শিক্ষার্থী ব্যবস্থাপনা',
  hr: 'শিক্ষক ও স্টাফ',
  exams: 'পরীক্ষা ও ফলাফল',
  fees: 'ফি ব্যবস্থাপনা',
  accounts: 'সাধারণ হিসাব',
  routine: 'রুটিন ব্যবস্থাপনা',
  layout: 'কার্ড ও সনদপত্র',
  messages: 'মেসেজ ও এসএমএস',
  admission: 'অনলাইন ভর্তি',
};
