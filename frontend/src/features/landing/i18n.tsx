import React, { createContext, useContext, useState } from 'react';
import { VI_ABOUT, EN_ABOUT } from './aboutTranslations';

export type Language = 'vi' | 'en';

interface I18nContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string, params?: Record<string, any>) => any;
}

const VI_TRANSLATIONS: Record<string, any> = {
  // common
  'common:brand': 'SoftSkill AI',
  'common:brandTag': 'Soft Skills',
  'common:loading': 'Đang tải...',
  'common:viewAll': 'Xem tất cả',
  'common:nav.home': 'Trang chủ',
  'common:nav.courses': 'Khoá học',
  'common:nav.achievements': 'Thành tích',
  'common:nav.community': 'Cộng đồng',
  'common:nav.competitions': 'Competitions',
  'common:nav.about': 'Giới thiệu',
  'common:nav.test': 'Test',
  'common:nav.game': 'Bài tập',
  'common:nav.dfl24': 'DFL24 ↗',
  'common:nav.emailUs': 'Liên hệ',
  'common:nav.menu': 'Menu',
  'common:footer.training': 'Học tập',
  'common:footer.contact': 'Liên hệ',
  'common:footer.address': 'Nền tảng rèn luyện kỹ năng mềm cùng AI.\nDành cho sinh viên, giáo viên và trường học.',
  'common:footer.copy': '© {{year}} SoftSkill AI — Rèn luyện để tự tin hơn',
  'common:registrationTicker.summary': '{{count}} người đã đăng ký khóa {{course}}',
  'common:registrationTicker.honorificFemale': 'Chị',
  'common:registrationTicker.justNow': 'đã đăng ký vừa rồi',
  'common:registrationTicker.summaryPrefix': 'người đã đăng ký khóa',

  // home
  'home:hero.title': 'Rèn luyện kỹ năng mềm, tự tin chinh phục tương lai',
  'home:hero.subtitle':
    'SoftSkill AI giúp bạn rèn luyện giao tiếp, thuyết trình, tư duy phản biện và kỹ năng phỏng vấn qua các bài học thực hành cùng AI.',
  'home:hero.cta': 'Đăng ký ngay',
  'home:hero.openEnrolment': 'Đang mở đăng ký',
  'home:hero.comingSoon': 'Sắp ra mắt',
  'home:hero.previous': 'Khoá trước',
  'home:hero.next': 'Khoá tiếp theo',
  'home:hero.fallbackTitle': 'Blockchain Transforming Business',
  'home:hero.fallbackDescription':
    'Được phát triển cùng WU Vienna (xếp hạng #1 châu Âu) và The Austrian Blockchain Center, do Danang Fintech Lab (DFL24) tự hào triển khai.',
  'home:hero.modules': '{{count}} modules',

  'home:showcase.titleLead': 'Khám phá ',
  'home:showcase.titleAccent': 'cách',
  'home:showcase.titleTail': ' bạn sẽ học :)',
  'home:showcase.quoteLead': '«Chúng tôi <',
  'home:showcase.quoteAccent1': 'kết nối',
  'home:showcase.quoteMid': '> chuyên môn, ngành công nghiệp và <',
  'home:showcase.quoteAccent2': 'khát vọng',
  'home:showcase.quoteTail': '> để tự tin học tập, làm việc và dẫn dắt tương lai.»',

  'home:testimonials.heading': 'Học viên nói gì về chúng tôi',
  'home:testimonials.items': [
    {
      quote:
        'Sau vài tuần luyện tập, tôi tự tin hơn rất nhiều khi trình bày ý tưởng trước lớp và trước khách hàng.',
      author: 'Sinh viên · Khóa kỹ năng thuyết trình',
    },
    {
      quote:
        'Các tình huống thực hành giúp tôi biết cách lắng nghe và phản hồi tích cực trong những cuộc họp khó.',
      author: 'Nhân viên văn phòng · Khóa giao tiếp',
    },
    {
      quote:
        'AI chỉ ra đúng điểm tôi nói vòng vo và gợi ý cách diễn đạt ngắn gọn, dễ hiểu hơn.',
      author: 'Học viên · SoftSkill AI',
    },
    {
      quote:
        'Tôi học được cách đặt câu hỏi mở và tư duy phản biện thay vì chỉ đồng ý với ý kiến đầu tiên.',
      author: 'Sinh viên · Khóa tư duy phản biện',
    },
    {
      quote:
        'Mỗi bài học ngắn, dễ bắt đầu và có phản hồi ngay nên tôi duy trì được thói quen luyện tập mỗi ngày.',
      author: 'Học viên · Lộ trình kỹ năng mềm',
    },
  ],

  'home:faq.filters': ['SoftSkill AI', 'Khoá học', 'Lộ trình học', 'Cộng đồng'],
  'home:faq.stillQuestions': 'Vẫn còn thắc mắc?',

  'home:contact.watermark': 'Contact',
  'home:contact.fullName': 'Họ và tên',
  'home:contact.email': 'Email',
  'home:contact.company': 'Công ty',
  'home:contact.phone': 'Số điện thoại',
  'home:contact.message': 'Lời nhắn',
  'home:contact.fullNamePlaceholder': 'vd Nguyễn Văn A',
  'home:contact.emailPlaceholder': 'vd nguyenvana@gmail.com',
  'home:contact.companyPlaceholder': 'vd Tên công ty',
  'home:contact.phonePlaceholder': 'vd 000-000-000',
  'home:contact.messagePlaceholder': 'vd Để lại ý tưởng của bạn ở đây...',
  'home:contact.send': 'Gửi.',
  'home:contact.sending': 'Đang gửi...',
  'home:contact.success': 'Cảm ơn bạn! Tin nhắn đã được gửi — chúng tôi sẽ phản hồi sớm nhất.',
  'home:contact.error': 'Đã có lỗi xảy ra. Vui lòng thử lại hoặc liên hệ qua support@softskill.ai.',
  'home:contact.validation.fullNameRequired': 'Vui lòng nhập họ và tên',
  'home:contact.validation.emailInvalid': 'Vui lòng nhập email hợp lệ',
  'home:contact.validation.companyRequired': 'Vui lòng nhập tên công ty',
  'home:contact.validation.phoneRequired': 'Vui lòng nhập số điện thoại',

  'home:footer.brand': 'SoftSkill AI.',
  'home:footer.copyright': 'Bản quyền © {{year}} SoftSkill AI. | Rèn luyện kỹ năng mềm cùng AI',
  'home:footer.privacy': 'Chính sách bảo mật',
  'home:footer.terms': 'Điều khoản & Điều kiện',

  'home:programOutcomes.pill': 'TẠI SOFTSKILL AI, CHÚNG TÔI CÓ',
  'home:programOutcomes.headingPart1': 'Một Lộ Trình',
  'home:programOutcomes.headingPart2': 'Ba Năng Lực',
  'home:programOutcomes.mainText':
    'SoftSkill AI giúp bạn biến kiến thức thành hành động qua luyện tập giao tiếp, thuyết trình và tư duy phản biện trong những tình huống thực tế.',
  'home:programOutcomes.cards.students.title': 'Sinh Viên',
  'home:programOutcomes.cards.students.desc':
    'Giao tiếp rõ ràng, lắng nghe chủ động và xây dựng kết nối tích cực.',
  'home:programOutcomes.cards.professionals.title': 'Giáo Viên',
  'home:programOutcomes.cards.professionals.desc':
    'Thuyết trình tự tin, trình bày ý tưởng mạch lạc và thuyết phục người nghe.',
  'home:programOutcomes.cards.cfos.title': 'Trường Học',
  'home:programOutcomes.cards.cfos.desc':
    'Tư duy phản biện, giải quyết vấn đề và sẵn sàng cho học tập, công việc.',
  'home:programOutcomes.stats.value': '500+',
  'home:programOutcomes.stats.label': 'Học viên',

  'home:instructors.headingPart1': 'ĐỘI NGŨ',
  'home:instructors.headingPart2': 'CỦA CHÚNG TÔI',
  'home:instructors.subheading': 'Những người đồng hành tận tâm giúp bạn phát triển kỹ năng mềm mỗi ngày',
  'home:instructors.items.alfred.name': 'Trương Thanh Sơn',
  'home:instructors.items.alfred.role': 'FullStack · Trường Cao đẳng Đà Nẵng & Passerelles Numériques Việt Nam',

  // courses
  'courses:heroNew.title': 'Nền tảng rèn luyện kỹ năng mềm cùng AI',
  'courses:heroNew.subtitle':
    'Học giao tiếp, thuyết trình, tư duy phản biện và quản trị bản thân qua các bài học thực hành ngắn gọn, dễ áp dụng.',
  'courses:heroNew.cta': 'Bắt đầu luyện tập',
  'courses:available.eyebrow': 'Khoá học hiện có',
  'courses:available.heading': 'Khóa học\nkỹ năng mềm',
  'courses:available.lede':
    'Chọn lộ trình phù hợp để rèn luyện tư duy, giao tiếp và năng lực tự phát triển trong học tập, công việc và cuộc sống.',
  'courses:tile.openEnrolment': 'Học ngay',
  'courses:tile.comingSoon': 'Sắp ra mắt',
  'courses:tile.comingSoonDesc':
    'Chúng tôi đang hoàn thiện nội dung và lịch học chi tiết cho khoá tiếp theo. Để lại thông tin để nhận thông báo sớm nhất.',
  'courses:tile.modules': '{{count}} modules',
  'courses:list.noSeats': 'Hết chỗ',
  'courses:meta.operatingLabel': 'Hoạt động từ',
  'courses:meta.operatingValue': 'Đà Nẵng · 2026',
  'courses:meta.formatLabel': 'Hình thức',
  'courses:meta.formatValue': 'Theo cohort · do chuyên gia trực tiếp dạy',
  'courses:meta.joinLabel': 'Cách đăng ký',
  'courses:meta.joinValue': 'Đăng ký theo đợt, không cần tài khoản',
  'courses:showcase.titleLead': 'Khám phá ',
  'courses:showcase.titleAccent1': 'cách chúng tôi dạy',
  'courses:showcase.titleMid': ', ',
  'courses:showcase.titleAccent2': 'vì sao hiệu quả',
  'courses:showcase.titleTail': ' :)',
  'courses:showcase.subtitle': 'Chương trình của chúng tôi xây dựng quanh ba nguyên tắc',
  'courses:showcase.principles': [
    {
      label: 'Học qua video bài giảng',
      detail: 'Video bài giảng uy tín, dễ hiểu và học tự do theo thời gian phù hợp với bạn',
    },
    {
      label: 'Luyện qua tình huống',
      detail: 'Thực hành giao tiếp, thuyết trình và giải quyết vấn đề trong bối cảnh gần gũi',
    },
    {
      label: 'Tiến bộ có thể đo lường',
      detail: 'Theo dõi tiến độ và nhận gợi ý từ AI để xây dựng thói quen bền vững',
    },
  ],
  'courses:detail.faq': 'Những câu hỏi thường gặp',
  'courses:detail.faqIntro': 'Mọi điều bạn cần biết trước khi rèn luyện kỹ năng mềm cùng AI',
  'courses:detail.faqItems': [
    {
      question: 'Tôi có cần nền tảng trước khi học không?',
      answer:
        'Không. Các bài học được thiết kế từ cơ bản đến nâng cao, phù hợp cho sinh viên, người đi làm và bất kỳ ai muốn giao tiếp, thuyết trình tự tin hơn.',
    },
    {
      question: 'Tôi sẽ luyện được những kỹ năng nào?',
      answer:
        'Bạn sẽ luyện giao tiếp, thuyết trình, lắng nghe, tư duy phản biện, phỏng vấn và xử lý các tình huống thực tế.',
    },
    {
      question: 'AI hỗ trợ việc học như thế nào?',
      answer:
        'AI đưa ra tình huống luyện tập, phản hồi cách diễn đạt và gợi ý cải thiện để bạn tiến bộ sau mỗi lần thực hành.',
    },
    {
      question: 'Tôi có thể học theo tốc độ riêng không?',
      answer:
        'Có. Bạn có thể học bất cứ lúc nào, làm lại bài tập và theo dõi tiến độ cá nhân trên lộ trình học.',
    },
    {
      question: 'Các khóa học có thực sự miễn phí không?',
      answer:
        'Có. Các khóa học kỹ năng mềm hiện được cung cấp miễn phí để mọi sinh viên đều có thể bắt đầu rèn luyện.',
    },
  ],
};

const EN_TRANSLATIONS: Record<string, any> = {
  // common
  'common:brand': 'DFL24 Training',
  'common:brandTag': 'Training',
  'common:loading': 'Loading...',
  'common:viewAll': 'View all',
  'common:nav.home': 'Home',
  'common:nav.courses': 'Courses',
  'common:nav.achievements': 'Achievements',
  'common:nav.community': 'Community',
  'common:nav.competitions': 'Competitions',
  'common:nav.about': 'About',
  'common:nav.test': 'Test',
  'common:nav.game': 'Exercises',
  'common:nav.dfl24': 'DFL24 ↗',
  'common:nav.emailUs': 'Email us',
  'common:nav.menu': 'Menu',
  'common:footer.training': 'Training',
  'common:footer.contact': 'Contact',
  'common:footer.address': 'Da Nang Software Park 2, Nhu Nguyet Street,\nHai Chau Ward,\nDa Nang City',
  'common:footer.copy': '© {{year}} DFL24 — Danang Fintech Lab',
  'common:registrationTicker.summary': '{{count}} people registered for {{course}}',
  'common:registrationTicker.honorificFemale': 'Ms.',
  'common:registrationTicker.justNow': 'just registered',
  'common:registrationTicker.summaryPrefix': 'people registered for',

  // home
  'home:hero.title': 'Build soft skills, grow your confidence, shape your future',
  'home:hero.subtitle':
    'SoftSkill AI helps you practise communication, presentations, critical thinking and interview skills through practical AI-powered lessons.',
  'home:hero.cta': 'Apply Now',
  'home:hero.openEnrolment': 'Open Enrolment',
  'home:hero.comingSoon': 'Coming soon',
  'home:hero.previous': 'Previous course',
  'home:hero.next': 'Next course',
  'home:hero.fallbackTitle': 'Blockchain Transforming Business',
  'home:hero.fallbackDescription':
    'Developed in partnership with WU Vienna (ranked #1 in Europe) and The Austrian Blockchain Center, and proudly delivered by Danang Fintech Lab (DFL24).',
  'home:hero.modules': '{{count}} modules',

  'home:showcase.titleLead': 'Discover ',
  'home:showcase.titleAccent': 'how',
  'home:showcase.titleTail': ' you will learn :)',
  'home:showcase.quoteLead': '«We <',
  'home:showcase.quoteAccent1': 'bring',
  'home:showcase.quoteMid': '> together expertise, industry, and <',
  'home:showcase.quoteAccent2': 'ambition',
  'home:showcase.quoteTail': '> to learn, work, and lead with confidence.»',

  'home:testimonials.heading': 'What our students say',
  'home:testimonials.items': [
    {
      quote:
        "The sandbox access alone made this worth it — I tested two product ideas before we'd even finished the syllabus.",
      author: 'Fintech Founder · Cohort 1',
    },
    {
      quote:
        'Practitioner-led means exactly that. Our instructor was still shipping fintech products while teaching us.',
      author: 'Product Lead · Cohort 1',
    },
    {
      quote:
        'I came in for the certificate and left with a working mental model for evaluating blockchain use cases.',
      author: 'Investment Analyst · Cohort 1',
    },
    {
      quote:
        'No fluff, no theory-only slides — every session tied back to a real regulatory or business problem.',
      author: 'Compliance Lead · Cohort 1',
    },
    {
      quote:
        'Small cohort, real feedback. I got more out of four weeks here than a semester of generic online courses.',
      author: 'Digital Economy Strategist · Cohort 1',
    },
  ],

  'home:faq.filters': ['DFL24 Edu Hub', 'Courses', 'Sandbox', 'Careers'],
  'home:faq.stillQuestions': 'Still have questions?',

  'home:contact.watermark': 'Contact',
  'home:contact.fullName': 'Full name',
  'home:contact.email': 'Email',
  'home:contact.company': 'Company',
  'home:contact.phone': 'Phone Number',
  'home:contact.message': 'Leave a Message',
  'home:contact.fullNamePlaceholder': 'e.g Jane Doe',
  'home:contact.emailPlaceholder': 'e.g janedoe@gmail.com',
  'home:contact.companyPlaceholder': 'e.g Company name',
  'home:contact.phonePlaceholder': 'e.g 000-000-000',
  'home:contact.messagePlaceholder': 'e.g Leave your ideas here...',
  'home:contact.send': 'Send.',
  'home:contact.sending': 'Sending...',
  'home:contact.success': "Thanks! Your message has been sent — we'll get back to you soon.",
  'home:contact.error': 'Something went wrong. Please try again or email us at contact@dfl24.com.',
  'home:contact.validation.fullNameRequired': 'Please enter your full name',
  'home:contact.validation.emailInvalid': 'Please enter a valid email address',
  'home:contact.validation.companyRequired': 'Please enter your company name',
  'home:contact.phoneRequired': 'Please enter your phone number',

  'home:footer.brand': 'DFL24 Edu Hub.',
  'home:footer.copyright': 'Copyright © {{year}} DFL24 Edu Hub. | All Rights Reserved',
  'home:footer.privacy': 'Privacy Policy',
  'home:footer.terms': 'Terms & Conditions',

  'home:programOutcomes.pill': 'IN DFL24, WE HAVE',
  'home:programOutcomes.headingPart1': 'One Program',
  'home:programOutcomes.headingPart2': 'Three Outcomes',
  'home:programOutcomes.mainText':
    "DFL24 doesn't just teach you about Blockchain. DFL24 equips you to understand, evaluate, and practically apply Blockchain in the real world.",
  'home:programOutcomes.cards.students.title': 'Students',
  'home:programOutcomes.cards.students.desc':
    'Build a foundational understanding of Blockchain & Fintech, developing the analytical mindset required to navigate the digital economy.',
  'home:programOutcomes.cards.professionals.title': 'Professionals',
  'home:programOutcomes.cards.professionals.desc':
    'Translate blockchain knowledge into analytical capabilities to propose actionable, real-world solutions for businesses.',
  'home:programOutcomes.cards.cfos.title': 'CFOs - CEOs',
  'home:programOutcomes.cards.cfos.desc':
    'Transform Blockchain from a technology trend into a reliable foundation for validated, strategic decision-making.',
  'home:programOutcomes.stats.value': '500+',
  'home:programOutcomes.stats.label': 'Students',

  'home:instructors.headingPart1': 'OUR',
  'home:instructors.headingPart2': 'TEAM',
  'home:instructors.subheading': 'People who care about helping you build stronger soft skills every day',
  'home:instructors.items.alfred.name': 'Trương Thanh Sơn',
  'home:instructors.items.alfred.role': 'FullStack · Da Nang College & Passerelles Numériques Vietnam',

  // courses
  'courses:heroNew.title': "Where Vietnam's next fintech leaders are made",
  'courses:heroNew.subtitle':
    "Practitioner-led, cohort-based courses taught by the people building, regulating, and scaling fintech in Vietnam's rising financial hub.",
  'courses:heroNew.cta': 'Apply Now',
  'courses:available.eyebrow': 'Available Courses',
  'courses:available.heading': 'Open for\nEnrolment.',
  'courses:available.lede':
    'We started small and add new courses as our partner network and sandbox operations expand. The current program is listed below.',
  'courses:tile.openEnrolment': 'Open Enrolment',
  'courses:tile.comingSoon': 'Coming soon',
  'courses:tile.comingSoonDesc':
    'We are finalizing the syllabus and schedule for the next course. Sign up to get notified first.',
  'courses:tile.modules': '{{count}} modules',
  'courses:list.noSeats': 'No seats',
  'courses:meta.operatingLabel': 'Operating since',
  'courses:meta.operatingValue': 'Da Nang · 2026',
  'courses:meta.formatLabel': 'Format',
  'courses:meta.formatValue': 'Cohort-based · live practitioner-led',
  'courses:meta.joinLabel': 'How to join',
  'courses:meta.joinValue': 'Cohort-based, no account required',
  'courses:showcase.titleLead': 'Discover ',
  'courses:showcase.titleAccent1': 'how we teach',
  'courses:showcase.titleMid': ', ',
  'courses:showcase.titleAccent2': 'why it works',
  'courses:showcase.titleTail': ' :)',
  'courses:showcase.subtitle': 'Our curriculum is built around three core principles',
  'courses:showcase.principles': [
    {
      label: 'Learn from practitioners',
      detail: 'People directly designing, managing, and shipping fintech products',
    },
    {
      label: 'Test in a real sandbox',
      detail: 'The exact same tools startups use to go to market',
    },
    {
      label: 'Market-recognized credentials',
      detail: 'Assessments that validate actual capability, not just attendance hours',
    },
  ],
  'courses:detail.faq': 'Frequently asked questions',
  'courses:detail.faqIntro': 'Everything you need to know before joining',
  'courses:detail.faqItems': [
    {
      question: 'Do I need a coding background?',
      answer:
        'No. The program is designed for students, professionals seeking a globally recognized Blockchain certificate, startup founders, fintech & banking leaders, and corporate innovation teams. Focus is on Blockchain fundamentals, business strategy, and risk management — you learn to lead and decide, not write code.',
    },
    {
      question: 'What language is the course taught in?',
      answer:
        'The program is delivered in academic English to maintain the rigorous standards of WU Research Institute for Cryptoeconomics & Austrian Blockchain Center, with full Vietnamese support available throughout all sessions.',
    },
    {
      question: 'How is this certificate recognized globally?',
      answer:
        'WU Research Institute for Cryptoeconomics is part of the Vienna University of Economics and Business — one of Europe’s leading business schools with Triple Accreditation (AACSB, EQUIS, AMBA). The certificate is recognized globally as proof of completing one of Europe’s most rigorous Blockchain programs.',
    },
    {
      question: 'What is the format and schedule?',
      answer:
        'The course runs over 3–4 weeks in a flexible online format with bilingual English-Vietnamese support. In-person masterclasses may also be held during faculty visits from Vienna.',
    },
    {
      question: 'Are cohort sizes limited?',
      answer:
        'Yes. Cohorts are intentionally capped to ensure high engagement. Early Bird registration includes 15 seats with preferential tuition — register early to secure your spot.',
    },
  ],
};

function getDeep(obj: any, path: string) {
  const parts = path.split('.');
  let curr = obj;
  for (const part of parts) {
    if (curr == null) return undefined;
    curr = curr[part];
  }
  return curr;
}

const I18nContext = createContext<I18nContextType>({
  lang: 'vi',
  setLang: () => {},
  t: (key: string) => key,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Language>('vi');

  const t = (key: string, params?: Record<string, any>) => {
    const isEn = lang === 'en';
    const dict = isEn ? EN_TRANSLATIONS : VI_TRANSLATIONS;
    const aboutObj = isEn ? EN_ABOUT : VI_ABOUT;

    let res: any;

    if (key.startsWith('about:') || key.startsWith('about.')) {
      const propPath = key.replace(/^about[:.]/, '');
      res = getDeep(aboutObj, propPath);
    } else if (key in dict) {
      res = dict[key];
    } else {
      // try aboutObj as fallback
      const propPath = key.includes(':') ? key.split(':')[1] : key;
      res = getDeep(aboutObj, propPath);
      if (res === undefined) {
        res = dict[propPath] || dict[`home:${propPath}`] || dict[`common:${propPath}`] || dict[`courses:${propPath}`] || key;
      }
    }

    if (typeof res === 'string' && params) {
      let str = res;
      Object.entries(params).forEach(([paramKey, paramVal]) => {
        str = str.replace(new RegExp(`{{\\s*${paramKey}\\s*}}`, 'g'), String(paramVal));
      });
      return str;
    }

    return res;
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useLandingI18n() {
  return useContext(I18nContext);
}
