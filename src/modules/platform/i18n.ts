import type { LocaleCode } from "./types";

export interface LocalizedUiCopy {
  brandName: string;
  tagline: string;
  nav: {
    services: string;
    jobs: string;
    forEmployers: string;
    training: string;
    contact: string;
    openPortal: string;
  };
  hero: {
    regionNote: string;
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    trustCaption: string;
  };
  sections: {
    servicesKicker: string;
    servicesTitle: string;
    servicesIntro: string;
    viewAllServices: string;
    jobsKicker: string;
    jobsTitle: string;
    jobsIntro: string;
    browseAllJobs: string;
    processKicker: string;
    processTitle: string;
    candidatePathTab: string;
    employerPathTab: string;
    trainingKicker: string;
    trainingTitle: string;
    internationalTitle: string;
    internationalNotice: string;
    enquiryKicker: string;
    enquiryTitle: string;
    enquiryIntro: string;
    faqKicker: string;
    faqTitle: string;
  };
  processSteps: {
    candidate: readonly { step: string; title: string; detail: string }[];
    employer: readonly { step: string; title: string; detail: string }[];
  };
  footer: {
    explore: string;
    portals: string;
    policies: string;
    backToTop: string;
    disclaimer: string;
  };
}

export const UI_COPY: Record<LocaleCode, LocalizedUiCopy> = {
  en: {
    brandName: "Youthasia Consultancy Services",
    tagline: "Building Workforce, Shaping Tomorrow.",
    nav: {
      services: "Services",
      jobs: "Jobs",
      forEmployers: "For Employers",
      training: "Training",
      contact: "Contact",
      openPortal: "Open Portal",
    },
    hero: {
      regionNote: "West Bengal & Pan-India Workforce Advisory",
      headline: "Building Workforce, Shaping Tomorrow.",
      subheadline:
        "Youthasia Consultancy Services connects vetted employers and skilled professionals through structured recruitment, compliant staffing coordination, and workforce training.",
      primaryCta: "Explore Approved Jobs",
      secondaryCta: "Submit Hiring Requirement",
      trustCaption:
        "Published vacancies only · Transparent candidate stages · Kolkata & Regional India",
    },
    sections: {
      servicesKicker: "Core Capabilities",
      servicesTitle: "Eight structured workforce and recruitment disciplines.",
      servicesIntro:
        "Every engagement operates under defined service scopes, documented authorization, and transparent candidate communication.",
      viewAllServices: "View full service catalogue",
      jobsKicker: "Approved Vacancies",
      jobsTitle: "Current published opportunities across West Bengal and India.",
      jobsIntro:
        "Only verified, employer-authorized vacancies appear here. Filter by work mode or inspect full role requirements before applying.",
      browseAllJobs: "Search all approved jobs",
      processKicker: "How YCS Works",
      processTitle: "Accountable steps for candidates and hiring organizations.",
      candidatePathTab: "Candidate Journey",
      employerPathTab: "Employer Journey",
      trainingKicker: "Workforce Readiness",
      trainingTitle: "Structured training and skill development programmes.",
      internationalTitle: "International Recruitment — Future Capability",
      internationalNotice:
        "International placements are currently inactive. YCS does not accept foreign job applications or publish overseas offers until jurisdiction-specific regulatory licensing is formally approved.",
      enquiryKicker: "Direct Enquiry",
      enquiryTitle: "Speak with a YCS recruitment or staffing coordinator.",
      enquiryIntro:
        "Submit a general, candidate, employer, corporate, partner, or training enquiry. Please avoid sending sensitive identity or bank documents in initial enquiries.",
      faqKicker: "Common Questions",
      faqTitle: "Clear answers on verification, applications, and service scope.",
    },
    processSteps: {
      candidate: [
        { step: "01", title: "Register & Verify", detail: "Create an account and confirm your email and contact details." },
        { step: "02", title: "Complete Profile", detail: "Add work history, skills, location preferences, and CV summary." },
        { step: "03", title: "Discover Approved Jobs", detail: "Search published roles filtered by work mode, location, and compensation." },
        { step: "04", title: "Apply & Track Stage", detail: "Submit role-specific applications and view transparent review updates." },
      ],
      employer: [
        { step: "01", title: "Submit Requirement", detail: "Share role scope, headcount, location, and preferred engagement model." },
        { step: "02", title: "Organization Verification", detail: "YCS verifies company credentials and contractual service scope." },
        { step: "03", title: "Vacancy Authorization", detail: "Approved roles are published or assigned for targeted recruiter sourcing." },
        { step: "04", title: "Shortlist & Selection", detail: "Review vetted candidate profiles, coordinate interviews, and confirm onboarding." },
      ],
    },
    footer: {
      explore: "Explore",
      portals: "Portals & Journeys",
      policies: "Governance & Policies",
      backToTop: "Back to top",
      disclaimer: "Baseline operations workspace · West Bengal, India · INR currency standard",
    },
  },
  bn: {
    brandName: "Youthasia Consultancy Services",
    tagline: "কর্মশক্তি গঠন, আগামী দিনের নির্মাণ।",
    nav: {
      services: "পরিষেবা",
      jobs: "চাকরি",
      forEmployers: "নিয়োগকর্তাদের জন্য",
      training: "প্রশিক্ষণ",
      contact: "যোগাযোগ",
      openPortal: "পোর্টাল খুলুন",
    },
    hero: {
      regionNote: "পশ্চিমবঙ্গ ও সমগ্র ভারত কর্মশক্তি পরামর্শ",
      headline: "কর্মশক্তি গঠন, আগামী দিনের নির্মাণ।",
      subheadline:
        "ইউথএশিয়া কনসালটেন্সি সার্ভিসেস (YCS) যাচাইকৃত নিয়োগকর্তা এবং দক্ষ পেশাদারদের সুশৃঙ্খল নিয়োগ, স্টাফিং সমন্বয় এবং কর্মশক্তি প্রশিক্ষণের মাধ্যমে সংযুক্ত করে।",
      primaryCta: "অনুমোদিত চাকরি দেখুন",
      secondaryCta: "নিয়োগের প্রয়োজন জমা দিন",
      trustCaption:
        "শুধুমাত্র প্রকাশিত পদ · স্বচ্ছ আবেদন ধাপ · কলকাতা ও আঞ্চলিক ভারত",
    },
    sections: {
      servicesKicker: "মূল সক্ষমতা",
      servicesTitle: "আটটি সুসংগঠিত কর্মশক্তি ও নিয়োগ পরিষেবা।",
      servicesIntro:
        "প্রতিটি পরিষেবা নির্ধারিত কাজের পরিধি, নথিভুক্ত অনুমোদন এবং স্বচ্ছ যোগাযোগের অধীনে পরিচালিত হয়।",
      viewAllServices: "সব পরিষেবা দেখুন",
      jobsKicker: "অনুমোদিত শূন্যপদ",
      jobsTitle: "পশ্চিমবঙ্গ ও ভারতের সাম্প্রতিক প্রকাশিত সুযোগসমূহ।",
      jobsIntro:
        "শুধুমাত্র যাচাইকৃত ও নিয়োগকর্তা-অনুমোদিত পদ এখানে প্রদর্শিত হয়। কাজের ধরন অনুযায়ী ফিল্টার করুন।",
      browseAllJobs: "সব চাকরি খুঁজুন",
      processKicker: "YCS কীভাবে কাজ করে",
      processTitle: "প্রার্থী ও নিয়োগকর্তাদের জন্য দায়িত্বশীল ধাপসমূহ।",
      candidatePathTab: "প্রার্থীর যাত্রা",
      employerPathTab: "নিয়োগকর্তার যাত্রা",
      trainingKicker: "দক্ষতা উন্নয়ন",
      trainingTitle: "কর্মশক্তি প্রস্তুতি ও দক্ষতা প্রশিক্ষণ কর্মসূচি।",
      internationalTitle: "আন্তর্জাতিক নিয়োগ — ভবিষ্যৎ সক্ষমতা",
      internationalNotice:
        "আন্তর্জাতিক নিয়োগ বর্তমানে নিষ্ক্রিয়। যথাযথ আইনি অনুমোদন ছাড়া YCS কোনো বিদেশি চাকরির আবেদন গ্রহণ করে না।",
      enquiryKicker: "সরাসরি অনুসন্ধান",
      enquiryTitle: "YCS নিয়োগ বা স্টাফিং সমন্বয়কারীর সাথে কথা বলুন।",
      enquiryIntro:
        "সাধারণ, প্রার্থী, নিয়োগকর্তা বা প্রশিক্ষণ সংক্রান্ত অনুসন্ধান পাঠান। প্রাথমিক অনুসন্ধানে সংবেদনশীল পরিচয়পত্র বা ব্যাংক তথ্য দেবেন না।",
      faqKicker: "সাধারণ প্রশ্নাবলি",
      faqTitle: "যাচাইকরণ, আবেদন এবং পরিষেবা সংক্রান্ত স্পষ্ট উত্তর।",
    },
    processSteps: {
      candidate: [
        { step: "০১", title: "নিবন্ধন ও যাচাইকরণ", detail: "অ্যাকাউন্ট তৈরি করুন এবং ইমেল ও যোগাযোগের তথ্য নিশ্চিত করুন।" },
        { step: "০২", title: "প্রোফাইল সম্পূর্ণ করুন", detail: "অভিজ্ঞতা, দক্ষতা, পছন্দের স্থান এবং সিভি সারসংক্ষেপ যোগ করুন।" },
        { step: "০৩", title: "অনুমোদিত চাকরি খুঁজুন", detail: "কাজের ধরন, শহর এবং বেতন কাঠামো অনুযায়ী পদ অনুসন্ধান করুন।" },
        { step: "০৪", title: "আবেদন ও ধাপ দেখুন", detail: "আবেদন জমা দিন এবং স্বচ্ছভাবে পর্যালোচনার অগ্রগতি দেখুন।" },
      ],
      employer: [
        { step: "০১", title: "প্রয়োজন জমা দিন", detail: "পদের বিবরণ, লোকবল সংখ্যা, স্থান এবং পরিষেবার ধরন জানান।" },
        { step: "০২", title: "প্রতিষ্ঠান যাচাইকরণ", detail: "YCS প্রতিষ্ঠানের তথ্য ও পরিষেবা চুক্তির পরিধি যাচাই করে।" },
        { step: "০৩", title: "শূন্যপদ অনুমোদন", detail: "অনুমোদিত পদ প্রকাশিত হয় বা নির্ধারিত রিক্রুটার সোর্সিং শুরু হয়।" },
        { step: "০৪", title: "সংক্ষিপ্ত তালিকা ও নির্বাচন", detail: "যাচাইকৃত প্রার্থীদের প্রোফাইল দেখুন, সাক্ষাৎকার নিন এবং নিয়োগ চূড়ান্ত করুন।" },
      ],
    },
    footer: {
      explore: "অন্বেষণ করুন",
      portals: "পোর্টালসমূহ",
      policies: "নীতিমালা",
      backToTop: "উপরে ফিরে যান",
      disclaimer: "ভিত্তি কার্যক্রম · পশ্চিমবঙ্গ, ভারত · INR মুদ্রা মানদণ্ড",
    },
  },
  hi: {
    brandName: "Youthasia Consultancy Services",
    tagline: "कार्यबल का निर्माण, कल का आकार।",
    nav: {
      services: "सेवाएं",
      jobs: "नौकरियां",
      forEmployers: "नियोक्ताओं के लिए",
      training: "प्रशिक्षण",
      contact: "संपर्क",
      openPortal: "पोर्टल खोलें",
    },
    hero: {
      regionNote: "पश्चिम बंगाल और अखिल भारतीय कार्यबल परामर्श",
      headline: "कार्यबल का निर्माण, कल का आकार।",
      subheadline:
        "यूथएशिया कंसल्टेंसी सर्विसेज (YCS) सत्यापित नियोक्ताओं और कुशल पेशेवरों को सुव्यवस्थित भर्ती, अनुपालन स्टाफिंग समन्वय और प्रशिक्षण के माध्यम से जोड़ता है।",
      primaryCta: "स्वीकृत नौकरियां देखें",
      secondaryCta: "भर्ती आवश्यकता भेजें",
      trustCaption:
        "केवल प्रकाशित पद · पारदर्शी आवेदन चरण · कोलकाता और क्षेत्रीय भारत",
    },
    sections: {
      servicesKicker: "मुख्य क्षमताएं",
      servicesTitle: "आठ सुव्यवस्थित कार्यबल और भर्ती सेवाएं।",
      servicesIntro:
        "प्रत्येक सेवा स्पष्ट कार्यक्षेत्र, प्रलेखित प्राधिकरण और पारदर्शी संवाद के अंतर्गत संचालित होती है।",
      viewAllServices: "सभी सेवाएं देखें",
      jobsKicker: "स्वीकृत रिक्तियां",
      jobsTitle: "पश्चिम बंगाल और भारत में वर्तमान प्रकाशित अवसर।",
      jobsIntro:
        "यहाँ केवल सत्यापित और नियोक्ता-अधिकृत रिक्तियां दिखाई जाती हैं। कार्य मोड के अनुसार फ़िल्टर करें।",
      browseAllJobs: "सभी स्वीकृत नौकरियां खोजें",
      processKicker: "YCS कार्यप्रणाली",
      processTitle: "उम्मीदवारों और नियोक्ताओं के लिए उत्तरदायी चरण।",
      candidatePathTab: "उम्मीदवार प्रक्रिया",
      employerPathTab: "नियोक्ता प्रक्रिया",
      trainingKicker: "कार्यबल तत्परता",
      trainingTitle: "संरचित प्रशिक्षण और कौशल विकास कार्यक्रम।",
      internationalTitle: "अंतरराष्ट्रीय भर्ती — भावी क्षमता",
      internationalNotice:
        "अंतरराष्ट्रीय भर्ती वर्तमान में निष्क्रिय है। संबंधित विनियामक अनुमोदन के बिना YCS कोई विदेशी आवेदन स्वीकार नहीं करता।",
      enquiryKicker: "सीधी पूछताछ",
      enquiryTitle: "YCS भर्ती या स्टाफिंग समन्वयक से संपर्क करें।",
      enquiryIntro:
        "सामान्य, उम्मीदवार, नियोक्ता या प्रशिक्षण संबंधी पूछताछ भेजें। प्रारंभिक पूछताछ में संवेदनशील पहचान या बैंक दस्तावेज़ न भेजें।",
      faqKicker: "सामान्य प्रश्न",
      faqTitle: "सत्यापन, आवेदन और सेवा दायरे पर स्पष्ट उत्तर।",
    },
    processSteps: {
      candidate: [
        { step: "01", title: "पंजीकरण व सत्यापन", detail: "खाता बनाएं और ईमेल व संपर्क विवरण की पुष्टि करें।" },
        { step: "02", title: "प्रोफ़ाइल पूर्ण करें", detail: "कार्य अनुभव, कौशल, पसंदीदा स्थान और CV सारांश जोड़ें।" },
        { step: "03", title: "स्वीकृत पद खोजें", detail: "कार्य मोड, शहर और वेतन संरचना के आधार पर रिक्तियां खोजें।" },
        { step: "04", title: "आवेदन व स्थिति देखें", detail: "आवेदन जमा करें और पारदर्शी समीक्षा चरण ट्रैक करें।" },
      ],
      employer: [
        { step: "01", title: "आवश्यकता भेजें", detail: "पद का दायरा, संख्या, स्थान और सेवा मॉडल साझा करें।" },
        { step: "02", title: "संगठन सत्यापन", detail: "YCS कंपनी विवरण और अनुबंध दायरे की समीक्षा करता है।" },
        { step: "03", title: "रिक्ति प्राधिकरण", detail: "स्वीकृत पद प्रकाशित होते हैं या लक्षित सोर्सिंग शुरू होती है।" },
        { step: "04", title: "शॉर्टलिस्ट व चयन", detail: "सत्यापित प्रोफ़ाइल की समीक्षा करें, साक्षात्कार लें और ऑनबोर्डिंग पूर्ण करें।" },
      ],
    },
    footer: {
      explore: "अन्वेषण करें",
      portals: "पोर्टल",
      policies: "शासन और नीतियां",
      backToTop: "ऊपर जाएं",
      disclaimer: "आधारभूत संचालन कार्यक्षेत्र · पश्चिम बंगाल, भारत · INR मुद्रा मानक",
    },
  },
};
