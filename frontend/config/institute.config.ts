/**
 * Centralized Institute Content & Branding Configuration
 * 
 * Edit this file to update institute branding, contact information,
 * hero copy, mission/vision, and section highlights across the public landing page.
 */

export interface InstituteCampus {
  id: string;
  name: string;
  city: string;
  badge: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  operatingHours: string;
  features: string[];
}

export interface InstituteConfig {
  brand: {
    name: string;
    legalName: string;
    shortName: string;
    tagline: string;
    slogan: string;
    primaryColor: string;
    secondaryColor: string;
    establishedYear: number;
  };
  hero: {
    badge: string;
    headline: string;
    subheadline: string;
    primaryCtaText: string;
    primaryCtaLink: string;
    secondaryCtaText: string;
    secondaryCtaLink: string;
  };
  about: {
    badge: string;
    title: string;
    leadParagraph: string;
    mission: string;
    vision: string;
    teachingApproach: string[];
    learningEnvironment: string[];
  };
  hybrid: {
    badge: string;
    title: string;
    description: string;
    physicalTitle: string;
    physicalPoints: string[];
    onlineTitle: string;
    onlinePoints: string[];
  };
  campuses: InstituteCampus[];
  contact: {
    headquartersAddress: string;
    generalPhone: string;
    hotline: string;
    whatsApp: string;
    generalEmail: string;
    admissionsEmail: string;
    businessHours: string;
    timeZone: string;
    socialLinks: {
      platform: string;
      url: string;
    }[];
  };
}

export const instituteConfig: InstituteConfig = {
  brand: {
    name: 'EnglishGate Institute',
    legalName: 'EnglishGate Educational Institute (Pvt) Ltd',
    shortName: 'EnglishGate',
    tagline: 'Premier Hybrid English Language Institute Sri Lanka',
    slogan: 'Learn Today. Build Your Future.',
    primaryColor: '#1e3a8a', // Blue 900
    secondaryColor: '#0f172a', // Slate 900
    establishedYear: 2021,
  },

  hero: {
    badge: "Sri Lanka's Modern Hybrid LMS Platform",
    headline: 'Learn Today. Build Your Future.',
    subheadline:
      'Discover quality English education through expert teachers, interactive learning experiences, and flexible online and physical classes across Sri Lanka.',
    primaryCtaText: 'Explore Courses',
    primaryCtaLink: '#courses',
    secondaryCtaText: 'Join Now',
    secondaryCtaLink: '/register',
  },

  about: {
    badge: 'About The Institute',
    title: 'Transforming English Language Mastery Through Modern Pedagogy',
    leadParagraph:
      'EnglishGate Institute is a dedicated higher educational institute in Sri Lanka providing high-impact English communication, IELTS exam preparation, and professional language training for students, school leavers, and working executives.',
    mission:
      'To empower every learner across Sri Lanka with fluent, confident English communication skills through structured curricula, dedicated faculty mentorship, and innovative hybrid educational technology.',
    vision:
      'To be recognized as the gold standard in hybrid English education across South Asia, making elite language mastery accessible, engaging, and directly impactful for career advancement.',
    teachingApproach: [
      'Interactive, communication-centric classroom discussions rather than passive lectures.',
      'Small batch cohorts ensuring personalized individual pronunciation & grammar feedback.',
      'Comprehensive study materials, lecture handouts, and digital PDF revision guides.',
      'Seamless blend of in-person classroom teaching and scheduled Zoom live sessions.',
    ],
    learningEnvironment: [
      'Air-conditioned modern lecture halls equipped with multimedia audio-visual projection.',
      'Dedicated student lounges and digital audio labs for IELTS listening practice.',
      'Supportive faculty office hours and individualized academic progress counseling.',
      'Safe, respectful, and motivating multicultural academic atmosphere.',
    ],
  },

  hybrid: {
    badge: 'Dual Delivery Model',
    title: 'Physical & Online Hybrid Learning',
    description:
      'Our dual-track pedagogy allows students to participate in person at our physical campuses or join interactive live Zoom lectures from the comfort of their home.',
    physicalTitle: 'Physical Classroom Learning',
    physicalPoints: [
      'Air-conditioned campus classrooms in Colombo, Kandy, and Gampaha.',
      'Direct, face-to-face interaction with senior lecturers and peers.',
      'Structured physical learning environment promoting discipline and focus.',
      'In-person spoken English practice, group presentations, and live debate sessions.',
      'On-site student support desks and counter tuition payment facilities.',
    ],
    onlineTitle: 'Interactive Online Learning via Zoom',
    onlinePoints: [
      'Live Zoom lectures with two-way audio, interactive polling, and chat.',
      'Immediate access to digital PDF course materials and lecture slides.',
      'Cloud video recording archives of published sessions for continuous revision.',
      'Flexible scheduling suitable for working professionals and outstation students.',
      'Secure student portal access verified by active monthly subscription.',
    ],
  },

  campuses: [
    {
      id: 'colombo',
      name: 'Colombo 03 Main Campus',
      city: 'Colombo',
      badge: 'Headquarters & Language Lab',
      tagline: 'Main Academic Campus & Multimedia Language Laboratory',
      address: '240 Galle Road, Kollupitiya, Colombo 03, Western Province',
      phone: '+94 11 234 5678',
      email: 'colombo@englishgate.lk',
      operatingHours: 'Monday - Sunday: 8:00 AM - 8:00 PM',
      features: [
        'Central lecture auditorium',
        'Advanced multimedia audio language lab',
        'Weekday evening & weekend batches',
        'Cash & card counter payment desk',
      ],
    },
    {
      id: 'kandy',
      name: 'Kandy City Academic Hub',
      city: 'Kandy',
      badge: 'Central Province Branch',
      tagline: 'Central Province Regional Learning Center',
      address: '58 Dalada Veediya, Kandy City Centre, Central Province',
      phone: '+94 81 234 5678',
      email: 'kandy@englishgate.lk',
      operatingHours: 'Monday - Saturday: 8:30 AM - 6:30 PM',
      features: [
        'IELTS intensive coaching halls',
        'Interactive weekend speaking clubs',
        'Digital study materials kiosk',
        'Student counseling & registration center',
      ],
    },
    {
      id: 'gampaha',
      name: 'Gampaha Regional Center',
      city: 'Gampaha',
      badge: 'Western Province Hub',
      tagline: 'Western Province Regional Academic Branch',
      address: '112 Colombo Road, Gampaha City, Western Province',
      phone: '+94 33 234 5678',
      email: 'gampaha@englishgate.lk',
      operatingHours: 'Monday - Saturday: 8:30 AM - 6:00 PM',
      features: [
        'School-leaver foundational English classes',
        'Morning & afternoon batch schedules',
        'Spoken English presentation stages',
        'On-site admission guidance desk',
      ],
    },
  ],

  contact: {
    headquartersAddress: '240 Galle Road, Kollupitiya, Colombo 03, Sri Lanka',
    generalPhone: '+94 11 234 5678',
    hotline: '+94 77 123 4567',
    whatsApp: '+94 77 123 4567',
    generalEmail: 'info@englishgate.lk',
    admissionsEmail: 'admissions@englishgate.lk',
    businessHours: 'Monday - Sunday: 8:00 AM - 8:00 PM (Asia/Colombo)',
    timeZone: 'Asia/Colombo (UTC+05:30)',
    socialLinks: [
      { platform: 'Facebook', url: 'https://facebook.com/englishgate.lk' },
      { platform: 'YouTube', url: 'https://youtube.com/@englishgate_lk' },
      { platform: 'LinkedIn', url: 'https://linkedin.com/company/englishgate-lms' },
      { platform: 'Instagram', url: 'https://instagram.com/englishgate.lk' },
    ],
  },
};

