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
            lang === 'en' ? 'bg-white text-[#1e40af]' : 'text-white/90 hover:text-white'
          }`}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => setLang('bn')}
          className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            lang === 'bn' ? 'bg-white text-[#1e40af]' : 'text-white/90 hover:text-white'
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
  'Student Management': 'শিক্ষার্থী ব্যবস্থাপনা',
  'HR Management': 'শিক্ষক ও স্টাফ ব্যবস্থাপনা',
  'Academic Operations': 'একাডেমিক কার্যক্রম',
  'Exam Management': 'পরীক্ষা ব্যবস্থাপনা',
  'Account Management': 'হিসাব ও ফি ব্যবস্থাপনা',
  'Accounts & Utilities': 'ইউটিলিটি ও অন্যান্য',
  'Routine Management': 'রুটিন ব্যবস্থাপনা',
  'Layout Management': 'লেআউট ও সনদ ব্যবস্থাপনা',
  'Message & Notification': 'মেসেজ ও নোটিফিকেশন',
  Administration: 'প্রশাসন',
};

export const SIDEBAR_GROUP_BN: Record<string, string> = {
  'grp-master-settings': 'মাস্টার সেটিংস',
  'grp-students': 'শিক্ষার্থী ব্যবস্থাপনা',
  'grp-student-info': 'শিক্ষার্থী তথ্য (Student Info)',
  'grp-student-attendance': 'শিক্ষার্থী হাজিরা (Attendance)',
  'grp-hr': 'শিক্ষক ও স্টাফ (HR)',
  'grp-hr-attendance': 'স্টাফ হাজিরা (HR Attendance)',
  'grp-exams': 'পরীক্ষা ও ফলাফল',
  'grp-class-test': 'ক্লাস টেস্ট (Class Test)',
  'grp-semester-exam': 'সেমিস্টার পরীক্ষা (Semester Exam)',
  'grp-combined-result': 'সমন্বিত ফলাফল (Combined Result)',
  'grp-fees': 'ফি ব্যবস্থাপনা (Fees)',
  'grp-open-payment': 'ওপেন পেমেন্ট (Open Payment)',
  'grp-accounts': 'সাধারণ হিসাব (Accounts)',
  'grp-routine': 'রুটিন ব্যবস্থাপনা',
  'grp-layout': 'কার্ড ও সনদপত্র',
  'grp-messages': 'মেসেজ ও নোটিফিকেশন',
  'grp-admin': 'ইউজার ও পোর্টাল',
  'grp-user-management': 'ইউজার ব্যবস্থাপনা (User Management)',
  'grp-online-admission': 'অনলাইন ভর্তি (Online Admission)',
  'grp-help-mate': 'হেল্প মেট (Help Mate)',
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
  'nav-stu-reg': 'নিবন্ধন (Registration)',
  'nav-stu-enroll': 'ভর্তি ফর্ম (Enrollment Form)',
  'nav-stu-excel': 'এক্সেল ফর্ম (Excel Form)',
  'nav-stu-update': 'তথ্য আপডেট (Update)',
  'nav-stu-update-basic': 'মৌলিক তথ্য (Basic Info)',
  'nav-stu-update-academic': 'একাডেমিক তথ্য (Academic Info)',
  'nav-stu-update-id': 'শিক্ষার্থী আইডি (Student ID)',
  'nav-stu-update-other': 'অন্যান্য তথ্য (Other Info)',
  'nav-stu-update-status': 'অবস্থা (Status)',
  'nav-stu-promo-folder': 'শ্রেণি উত্তীর্ণ (Promotion)',
  'nav-stu-promo-merit': 'মেধাক্রমসহ (With Merit)',
  'nav-stu-promo-without': 'মেধাক্রম ছাড়া (Without Merit)',
  'nav-stu-promo-pushback': 'পুশব্যাক / বাতিল (Pushback)',
  'nav-stu-report-folder': 'রিপোর্ট (Report)',
  'nav-stu-report-summary': 'সারসংক্ষেপ (Summary)',
  'nav-stu-report-details': 'বিস্তারিত (Details)',
  'nav-stu-rep-total': 'মোট শিক্ষার্থী (Total Student)',
  'nav-stu-rep-gender': 'লিঙ্গভিত্তিক (Gender Info)',
  'nav-stu-rep-religion': 'ধর্মভিত্তিক (Religion Info)',
  'nav-stu-list': 'শিক্ষার্থী তালিকা (Student List)',
  'nav-stu-promo': 'শ্রেণি উত্তীর্ণ (Promotion)',
  'nav-att-settings': 'সেটিংস (Settings)',
  'nav-att-time-folder': 'হাজিরা সময় সেটআপ',
  'nav-att-time-day': 'দিনভিত্তিক (Day Wise)',
  'nav-att-id-map': 'আইডি ম্যাপিং (ID Mapping)',
  'nav-att-take-folder': 'হাজিরা গ্রহণ (Take Attendance)',
  'nav-stu-att': 'দিনভিত্তিক (Day Wise)',
  'nav-att-take-exam': 'পরীক্ষার হাজিরা (Exam Attendance)',
  'nav-att-leave-folder': 'ছুটি ব্যবস্থাপনা (Leave Manage)',
  'nav-att-leave-type': 'ছুটির ধরন (Leave Type)',
  'nav-stu-leave': 'ছুটি ব্যবস্থাপনা (Leave Manage)',
  'nav-att-report-folder': 'রিপোর্ট (Report)',
  'nav-att-rep-blank': 'ফাঁকা শীট (Blank Sheets)',
  'nav-att-blank-daily': 'হাজিরা ফাঁকা শীট',
  'nav-att-blank-exam': 'পরীক্ষার হাজিরা ফাঁকা শীট',
  'nav-att-rep-details': 'বিস্তারিত তথ্য (Details Info.)',
  'nav-att-rep-student': 'শিক্ষার্থীভিত্তিক (Student Wise)',
  'nav-att-rep-section': 'শাখাভিত্তিক (Section Wise)',
  'nav-att-rep-sheet': 'হাজিরা শীট (Attendance Sheet)',
  'nav-att-rep-leave': 'ছুটির তথ্য (Leave Info.)',
  'nav-att-rep-device': 'ডিভাইস রিপোর্ট (Device Report)',
  'nav-att-device-log': 'ডিভাইস ডাটা লগ',
  'nav-stu-att-rep': 'হাজিরা রিপোর্ট',
  'nav-hr-settings': 'সেটিংস (Settings)',
  'nav-hr-reg': 'নিবন্ধন (Registration)',
  'nav-hr-enroll': 'নিয়োগ ফর্ম (Enrollment Form)',
  'nav-hr-excel': 'এক্সেল ফর্ম (Excel Form)',
  'nav-hr-update': 'তথ্য আপডেট (Update)',
  'nav-hr-profile': 'HR প্রোফাইল (HR Profile)',
  'nav-hr-status': 'অবস্থা (Status)',
  'nav-hr-assign-folder': 'দায়িত্ব বণ্টন (Assign)',
  'nav-hr-assign': 'বিষয় ও শ্রেণি শিক্ষক বণ্টন',
  'nav-hr-subject-teacher': 'বিষয় শিক্ষক (Subject Teacher)',
  'nav-hr-account-mapping': 'অ্যাকাউন্ট ম্যাপিং (Account Mapping)',
  'nav-hr-class-teacher': 'শ্রেণি শিক্ষক (Class Teacher)',
  'nav-hr-report-folder': 'রিপোর্ট (Report)',
  'nav-hr-assigned-subjects': 'নির্ধারিত বিষয়সমূহ',
  'nav-hr-teacher-list': 'শিক্ষক তালিকা (Teacher List)',
  'nav-hr-payroll': 'বেতন ও পে-স্লিপ',
  'nav-hr-att-settings': 'সেটিংস (Settings)',
  'nav-hr-att-type': 'হাজিরার ধরন (Attendance Type)',
  'nav-hr-att-time': 'সময় সেটআপ (Time Setup)',
  'nav-hr-att-id-map': 'আইডি ম্যাপিং (ID Mapping)',
  'nav-hr-take-att': 'হাজিরা গ্রহণ (Take Attendance)',
  'nav-hr-att': 'স্টাফ হাজিরা ও ছুটি',
  'nav-hr-leave-folder': 'ছুটি ব্যবস্থাপনা (Leave Manage)',
  'nav-hr-leave-type': 'ছুটির ধরন (Leave Type)',
  'nav-hr-leave-manage': 'ছুটি ব্যবস্থাপনা (Leave Manage)',
  'nav-hr-att-report-folder': 'রিপোর্ট (Report)',
  'nav-hr-att-details': 'বিস্তারিত তথ্য (Details Info)',
  'nav-hr-att-record': 'হাজিরা রেকর্ড (Attendance record)',
  'nav-hr-leave-info': 'ছুটির তথ্য (Leave Info)',
  'nav-hr-att-device': 'ডিভাইস রিপোর্ট (Device Report)',
  'nav-hr-device-log': 'ডিভাইস ডাটা লগ',
  'nav-exam-setup': 'পরীক্ষা ও গ্রেডিং সেটআপ',
  'nav-exam-marks': 'নম্বর ইনপুট ও প্রসেস',
  'nav-exam-reports': 'মার্কশিট ও টেবুলেশন',
  // Class Test
  'nav-ct-setting': 'সেটিং (Setting)',
  'nav-ct-create': 'তৈরি (Create)',
  'nav-ct-assign': 'অ্যাসাইন (Assign)',
  'nav-ct-mark-entry': 'নম্বর এন্ট্রি (Mark Entry)',
  'nav-ct-mark-section': 'শাখা ভিত্তিক (Section Wise)',
  'nav-ct-report': 'রিপোর্ট (Report)',
  'nav-ct-mark-list': 'নম্বর তালিকা (Mark List)',
  'nav-ct-list-section': 'শাখা ভিত্তিক (Section Wise)',
  'nav-ct-tabulation': 'টেবুলেশন শীট (Tabulation Sheet)',
  'nav-ct-marksheet': 'মার্কশিট (Mark Sheet)',
  'nav-ct-marksheet-section': 'শাখা ভিত্তিক (Section Wise)',
  // Semester Exam
  'nav-sem-setting': 'পরীক্ষা সেটিং (Exam Setting)',
  'nav-sem-startup': 'পরীক্ষা স্টার্টআপ (Exam Startup)',
  'nav-sem-exam-create': 'পরীক্ষা তৈরি (Exam Create)',
  'nav-sem-exam-assign': 'পরীক্ষা অ্যাসাইন (Exam Assign)',
  'nav-sem-exam-code': 'পরীক্ষা কোড (Exam Code)',
  'nav-sem-exam-grade': 'পরীক্ষা গ্রেড (Exam Grade)',
  'nav-sem-ct-mapping': 'ক্লাস টেস্ট ম্যাপিং',
  'nav-sem-exam-configure': 'পরীক্ষা কনফিগার',
  'nav-sem-mark-configure': 'নম্বর কনফিগার',
  'nav-sem-additional': 'অতিরিক্ত মূল্যায়ন',
  'nav-sem-add-attendance': 'হাজিরা নম্বর (Attendance)',
  'nav-sem-add-cocurricular': 'সহ-শিক্ষা কার্যক্রম',
  'nav-sem-exam-date': 'পরীক্ষার তারিখ কনফিগার',
  'nav-sem-manual-att': 'ম্যানুয়াল হাজিরা গণনা',
  'nav-sem-grace-mark': 'গ্রেস মার্ক কনফিগ',
  'nav-sem-mark-input': 'নম্বর ইনপুট (Mark Input)',
  'nav-sem-process': 'প্রসেস (Process)',
  'nav-sem-mark-process': 'নম্বর প্রসেস (Mark Process)',
  'nav-sem-result-process': 'ফলাফল প্রসেস (Result Process)',
  'nav-sem-merit-process': 'মেধাক্রম প্রসেস (Merit Process)',
  'nav-sem-reports': 'রিপোর্টস (Reports)',
  'nav-sem-rep-blank': 'ফাঁকা শীট (Blank Sheet)',
  'nav-sem-rep-blank-markinput': 'নম্বর ইনপুট শীট',
  'nav-sem-rep-summary': 'সারসংক্ষেপ (Summary)',
  'nav-sem-rep-unassigned': 'অসম্পূর্ণ নম্বর (Unassigned)',
  'nav-sem-rep-passfail': 'পাস/ফেল তথ্য (Pass/Fail)',
  'nav-sem-rep-grading': 'গ্রেডিং তথ্য (Grading Info)',
  'nav-sem-rep-details': 'বিস্তারিত (Details)',
  'nav-sem-rep-merit-list': 'মেধা তালিকা (Merit List)',
  'nav-sem-rep-result-info': 'ফলাফল তথ্য (Result Info)',
  'nav-sem-rep-fail-list': 'অকৃতকার্য তালিকা (Fail List)',
  'nav-sem-rep-layout': 'পরীক্ষার লেআউট (Exam Layout)',
  'nav-sem-rep-tabulation': 'টেবুলেশন শীট (Tabulation Sheet)',
  'nav-sem-rep-marksheet': 'মার্কশিট (Mark Sheet)',
  // Combined Result
  'nav-comb-setting': 'সেটিং (Setting)',
  'nav-comb-create': 'নাম তৈরি (Create Name)',
  'nav-comb-assign': 'পরীক্ষা অ্যাসাইন (Assign Exam)',
  'nav-comb-config': 'কনফিগারেশন (Configuration)',
  'nav-comb-process': 'প্রসেস (Process)',
  'nav-comb-result-process': 'ফলাফল প্রসেস (Result Process)',
  'nav-comb-merit-process': 'মেধাক্রম প্রসেস (Merit Process)',
  'nav-comb-report': 'রিপোর্ট (Report)',
  'nav-comb-rep-details': 'বিস্তারিত (Details)',
  'nav-comb-rep-merit-list': 'মেধা তালিকা (Merit List)',
  'nav-comb-rep-fail-list': 'অকৃতকার্য তালিকা (Fail List)',
  'nav-comb-rep-layout': 'পরীক্ষার লেআউট (Exam Layout)',
  'nav-comb-rep-tabulation': 'টেবুলেশন শীট (Tabulation Sheet)',
  'nav-comb-rep-marksheet': 'মার্কশিট (Mark Sheet)',
  'nav-fee-setup': 'ফি ম্যাপিং ও ছাড় (Waiver)',
  'nav-fee-collect': 'দ্রুত ফি আদায় ও রসিদ',
  'nav-fee-settings': 'সেটিংস (Settings)',
  'nav-fee-startup': 'ফি স্টার্টআপ (Fee Startup)',
  'nav-fee-mapping': 'ফি ম্যাপিং (Fee Mapping)',
  'nav-fee-amount-setup': 'টাকার পরিমাণ সেটআপ',
  'nav-fee-date-setup': 'তারিখ ও জরিমানা সেটআপ',
  'nav-fee-remove': 'ফি বাদ দিন (Fee Remove)',
  'nav-fee-remove-head': 'ফি হেড (Fee Head)',
  'nav-fee-remove-subhead': 'ফি সাব-হেড (Fee SubHead)',
  'nav-fee-waiver-folder': 'ছাড় (Waiver)',
  'nav-fee-waiver': 'ফি ছাড় (Fee Waiver)',
  'nav-fee-collection-folder': 'ফি আদায় (Fee Collection)',
  'nav-fee-quick-collect': 'দ্রুত আদায় (Quick Collection)',
  'nav-fee-report-folder': 'রিপোর্ট (Report)',
  'nav-fee-rep-summary': 'সারসংক্ষেপ (Summary)',
  'nav-fee-rep-ratio': 'পেমেন্ট অনুপাত (Payment Ratio)',
  'nav-fee-rep-headwise': 'হেড ভিত্তিক রিপোর্ট',
  'nav-fee-rep-details': 'বিস্তারিত (Details)',
  'nav-fee-rep-portfolio': 'ফি পোর্টফোলিও (Portfolio)',
  'nav-fee-rep-paid': 'পরিশোধিত তথ্য (Paid Info)',
  'nav-fee-rep-unpaid': 'বকেয়া তথ্য (Unpaid Info)',
  'nav-fee-rep-waiver': 'ছাড় তথ্য (Waiver Info)',
  'nav-fee-rep-remove': 'বাদকৃত ফি তথ্য (Remove Info)',
  'nav-fee-rep-online-folder': 'অনলাইন পেমেন্ট',
  'nav-fee-rep-online': 'বিস্তারিত (Details)',
  'nav-fee-delete-folder': 'মুছে ফেলুন (Delete)',
  'nav-fee-delete-collection': 'ফি কালেকশন বাতিল',
  'nav-op-settings': 'সেটিংস (Settings)',
  'nav-op-link-manage': 'লিংক ব্যবস্থাপনা (Link Manage)',
  'nav-op-fee-config': 'ফি কনফিগার (Fee Configure)',
  'nav-op-report': 'রিপোর্ট (Report)',
  'nav-op-rep-transaction': 'লেনদেন (Transaction)',
  'nav-acc-voucher': 'ভাউচার ও ফান্ড ট্রান্সফার',
  'nav-acc-reports': 'ব্যালেন্স শীট ও ক্যাশ ফ্লো',
  'nav-acc-voucher-entry': 'ভাউচার এন্ট্রি (Voucher Entry)',
  'nav-acc-v-payment': 'পেমেন্ট (Payment)',
  'nav-acc-v-receipt': 'রিসিপ্ট (Receipt)',
  'nav-acc-v-contra': 'কন্ট্রা (Contra)',
  'nav-acc-v-journal': 'জার্নাল (Journal)',
  'nav-acc-v-transfer': 'ফান্ড ট্রান্সফার (Fund Transfer)',
  'nav-acc-v-delete': 'ভাউচার বাতিল (Voucher Delete)',
  'nav-acc-core-reports': 'মূল রিপোর্ট (Core Reports)',
  'nav-acc-rep-balance': 'ব্যালেন্স শীট (Balance Sheet)',
  'nav-acc-rep-trial': 'ট্রায়াল ব্যালেন্স (Trial Balance)',
  'nav-acc-rep-income': 'আয়-ব্যয় বিবরণী (Income Statement)',
  'nav-acc-rep-book': 'অ্যাকাউন্ট বুক (Account Book)',
  'nav-acc-rep-cashflow': 'ক্যাশ ফ্লো স্টেটমেন্ট',
  'nav-acc-tx-reports': 'লেনদেন রিপোর্ট (Transaction)',
  'nav-acc-tx-voucher': 'ভাউচার ভিত্তিক (Voucher Wise)',
  'nav-acc-tx-user': 'ইউজার ভিত্তিক (User Wise)',
  'nav-acc-tx-transfer': 'ফান্ড ট্রান্সফার (Fund Transfer)',
  'nav-routine-class': 'ক্লাস ও পরীক্ষার রুটিন',
  'nav-rt-create': 'রুটিন তৈরি (Create Routine)',
  'nav-rt-create-class': 'ক্লাস রুটিন (Class Routine)',
  'nav-rt-create-exam': 'পরীক্ষার রুটিন (Exam Routine)',
  'nav-rt-report': 'রিপোর্ট (Report)',
  'nav-rt-rep-class-folder': 'ক্লাস রুটিন (Class Routine)',
  'nav-rt-rep-student': 'শিক্ষার্থী রুটিন (Student Routine)',
  'nav-rt-rep-hr': 'শিক্ষক রুটিন (HR Routine)',
  'nav-rt-rep-exam-folder': 'পরীক্ষার রুটিন (Exam Routine)',
  'nav-rt-rep-exam': 'পরীক্ষার রুটিন (Exam Routine)',
  'nav-layout-cards': 'আইডি কার্ড, প্রবেশপত্র ও টিসি',
  'nav-ly-template-config': 'টেমপ্লেট কনফিগার (Template Config)',
  'nav-ly-generate': 'টেমপ্লেট তৈরি (Generate Template)',
  'nav-ly-student-id': 'শিক্ষার্থী আইডি কার্ড',
  'nav-ly-hr-id': 'শিক্ষক/স্টাফ আইডি কার্ড',
  'nav-ly-admit-card': 'প্রবেশপত্র (Admit Card)',
  'nav-ly-seat-card': 'সিট প্ল্যান কার্ড (Seat Card)',
  'nav-ly-tc': 'ছাড়পত্র (Transfer Certificate)',
  'nav-ly-testimonial': 'প্রশংসাপত্র (Testimonial)',
  'nav-msg-sms': 'এসএমএস ও টেমপ্লেট',
  'nav-msg-create': 'তৈরি ও কনফিগার (Create)',
  'nav-msg-tpl-general': 'সাধারণ টেমপ্লেট (General Template)',
  'nav-msg-tpl-custom': 'কাস্টম টেমপ্লেট (Custom Template)',
  'nav-msg-phonebook': 'ফোন বুক (Phone Book)',
  'nav-msg-purchase-sms': 'এসএমএস ক্রয় (Purchase SMS)',
  'nav-msg-send': 'এসএমএস পাঠান (Send SMS)',
  'nav-msg-send-notification': 'নোটিফিকেশন ভিত্তিক (Notification Wise)',
  'nav-msg-send-person': 'ব্যক্তি ভিত্তিক (Person Wise)',
  'nav-msg-report': 'রিপোর্ট (Report)',
  'nav-msg-rep-sent': 'প্রেরিত এসএমএস (Send SMS)',
  'nav-msg-rep-purchase': 'এসএমএস ক্রয় (Purchase SMS)',
  'nav-portal-users': 'পোর্টাল ইউজার ও অনুমতি',
  'nav-um-role-folder': 'রোল ও অনুমতি (Role & Permission)',
  'nav-um-create-role': 'রোল তৈরি (Create Role)',
  'nav-um-create-user': 'ইউজার তৈরি (Create User)',
  'nav-um-auto-enroll': 'অটো এনরোল (Auto Enroll)',
  'nav-online-adm': 'অনলাইন ভর্তি',
  'nav-adm-setting': 'সেটিংস (Setting)',
  'nav-adm-link-manage': 'লিংক ব্যবস্থাপনা (Link Manage)',
  'nav-adm-subject-mapping': 'বিষয় ম্যাপিং (Subject Mapping)',
  'nav-adm-fee-config': 'ফি কনফিগার (Fee Config)',
  'nav-adm-config': 'ভর্তি কনফিগার (Admission Config)',
  'nav-adm-process': 'প্রসেস (Process)',
  'nav-adm-admit-student': 'শিক্ষার্থী ভর্তি (Admit Student)',
  'nav-adm-exam-marks': 'ভর্তি পরীক্ষার নম্বর',
  'nav-adm-report': 'রিপোর্ট (Report)',
  'nav-adm-rep-fund': 'ফান্ড ভিত্তিক রিপোর্ট',
  'nav-adm-rep-applicant': 'আবেদনকারী (Applicant)',
  'nav-adm-rep-applicant-info': 'আবেদনকারীর তথ্য (Applicant Info)',
  'nav-adm-rep-register': 'ভর্তি রেজিস্টার (Admission Register)',
  'nav-adm-rep-payment': 'পেমেন্ট তথ্য (Payment Info)',
  'nav-adm-rep-collection': 'আদায় তথ্য (Collection Info)',
  'nav-adm-rep-subject-folder': 'বিষয় (Subject)',
  'nav-adm-rep-subject': 'বিষয় বিস্তারিত (Subject Details)',
  'nav-help-support': 'সাপোর্ট পোর্টাল (Support Portal)',
  'nav-subscription': 'সাবস্ক্রিপশন তথ্য (Subscription Info)',
  'nav-help-billing': 'বিলিং তথ্য (Billing Info)',
  'nav-help-token': 'টোকেন সাবমিট (Token Submit)',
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
