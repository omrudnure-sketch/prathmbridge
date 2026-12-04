export const SITE_CONTENT = {
  brand: {
    name: 'PrathmBridge',
    shortTagline: 'Campus to Industry Engineering',
    isLogoPlaceholder: true,
    copyrightYear: new Date().getFullYear(),
  },

  // Populate official contact details here when finalized.
  contact: {
    email: '',
    phone: '',
    address: '',
    officeHours: '',
    socials: [],
  },

  navigation: [
    { label: 'Home', path: '/' },
    { label: 'About Us', path: '/about' },
    { label: 'Courses', path: '/courses' },
    { label: 'Events & Hackathons', path: '/events' },
    { label: 'Placements', path: '/placements' },
    { label: 'Contact', path: '/contact' },
  ],

  hero: {
    eyebrow: 'Get Started · Campus to Industry',
    headlineLine1Start: 'Industry',
    headlineLine1End: 'skills',
    headlineLine2Start: 'for your',
    headlineLine2End: 'Tech Career',
    subheadline:
      'At PrathmBridge, you learn by doing. Build real-world skills in AI, software development, data science and robotics through hands-on projects and practical experience.',
    primaryCta: { label: 'Explore Programs', to: '/courses' },
    secondaryCta: { label: 'Apply Now', to: '/contact' },
  },

  platformShowcase: {
    eyebrow: 'Learning Workspace',
    title: 'Inside the PrathmBridge Engineering Flow',
    tabs: [
      {
        id: 'ai-ml',
        label: 'AI & ML',
        metricLabel: 'Core Track Modules',
        metricValue: '04 Phases',
        focusLabel: 'Neural Modeling & Evaluation',
        activeBuild: 'Supervised Learning & Model Validation Lab',
        stack: ['Python', 'Pandas', 'Scikit-Learn', 'Deep Learning'],
        points: [42, 58, 65, 79, 86, 94],
      },
      {
        id: 'ai-agents',
        label: 'AI Agents',
        metricLabel: 'Automation Workflows',
        metricValue: 'Tool Calling',
        focusLabel: 'Agentic Pipelines & Orchestration',
        activeBuild: 'Multi-Step Tool & Retrieval Agent Capstone',
        stack: ['Prompt Systems', 'Tool Workflows', 'APIs', 'Automation'],
        points: [38, 52, 68, 74, 88, 96],
      },
      {
        id: 'software',
        label: 'Software Dev',
        metricLabel: 'Full-Stack Tracks',
        metricValue: '06 Stacks',
        focusLabel: 'APIs, Databases & Modern UI',
        activeBuild: 'Java / MERN / Python Production Web Build',
        stack: ['Java', 'React.js', 'Node.js', 'SQL / RDBMS'],
        points: [45, 60, 72, 81, 90, 95],
      },
      {
        id: 'data-science',
        label: 'Data Science',
        metricLabel: 'Analytical Fluency',
        metricValue: 'SQL + Python',
        focusLabel: 'Data Pipelines & Dashboards',
        activeBuild: 'Exploratory Analysis & BI Storytelling Project',
        stack: ['SQL', 'Python', 'Statistics', 'Visualization'],
        points: [40, 55, 64, 77, 85, 92],
      },
      {
        id: 'robotics',
        label: 'Robotics',
        metricLabel: 'Applied Automation',
        metricValue: 'Embedded + AI',
        focusLabel: 'Control Systems & Sensors',
        activeBuild: 'Autonomous Control & Logic Simulation Lab',
        stack: ['C Programming', 'Embedded Logic', 'Automation', 'Sensors'],
        points: [36, 49, 63, 75, 84, 91],
      },
    ],
  },

  trustIntro: {
    eyebrow: 'About Us',
    title: 'PrathmBridge is an engineering-first learning platform built for college students.',
    subheadline: 'Designed for an AI-first tech world',
    lead: 'We turn university theory into verifiable software, AI workflows, data systems, and career readiness.',
    floatingPills: [
      { label: 'Project-First Labs', detail: 'Real codebases' },
      { label: 'AI & Core CS', detail: 'Industry aligned' },
    ],
    highlights: [
      {
        label: 'Who It Helps',
        text: 'College students & fresh graduates stepping into engineering roles.',
      },
      {
        label: 'How You Learn',
        text: 'Guided builds, real stacks, and practical debugging labs.',
      },
      {
        label: 'Career Focus',
        text: 'Portfolio engineering, DSA drills, and mock interviews.',
      },
    ],
  },

  kineticMarquee: [
    'AI & Machine Learning',
    'AI Automation & AI Agents',
    'Software Development',
    'Data Science',
    'Robotics & Automation',
    'Career Readiness',
  ],

  impactShowcase: {
    eyebrow: 'Program Structure Metrics',
    slides: [
      {
        value: 22,
        suffix: '',
        label: 'Industry-Oriented Tracks',
        caption: 'Structured programs spanning FullStack, Frontend, Mobile, Basic CS, AI, and Specialized stacks.',
      },
      {
        value: 5,
        suffix: '',
        label: 'Core Skill Domains',
        caption: 'Focused tracks uniting AI/ML, Software Engineering, Data Science, Mobile & Robotics foundations.',
      },
      {
        value: 4,
        suffix: '',
        label: 'Guided Progression Stages',
        caption: 'Learn → Build → Practice → Industry Ready methodology embedded across every cohort.',
      },
      {
        value: 100,
        suffix: '%',
        label: 'Practical Project Focus',
        caption: 'Every module pairs core concepts with applied coding exercises and capstone builds.',
      },
    ],
  },

  skillsShowcase: {
    eyebrow: 'Skills & Technology',
    title: 'Capabilities Employers Expect From Day One',
    subtitle: 'Five core pillars spanning foundational computer science to emerging automation.',
    domains: [
      {
        id: 'ai-ml',
        tag: 'Intelligence',
        title: 'Artificial Intelligence & ML',
        description:
          'Model training, feature engineering, evaluation metrics, and applied machine learning workflows.',
        tools: ['Python', 'NumPy & Pandas', 'Scikit-Learn', 'Model Evaluation'],
        recommendedLink: { label: 'Explore Data Science & AI', to: '/courses/data-science-and-ai' },
      },
      {
        id: 'ai-agents',
        tag: 'Automation',
        title: 'AI Automation & AI Agents',
        description:
          'Design automated multi-step reasoning pipelines, API tool-calling agents, and workflow orchestration.',
        tools: ['Agent Workflows', 'APIs & Webhooks', 'Automation Logic', 'Evaluation'],
        recommendedLink: { label: 'Explore Python FullStack', to: '/courses/python-fullstack-development' },
      },
      {
        id: 'software',
        tag: 'Engineering',
        title: 'Software Development',
        description:
          'End-to-end FullStack, Frontend, Mobile, and core CS systems built with clean architecture.',
        tools: ['Java / Python', 'MERN & MEAN', 'React & Flutter', 'DSA & RDBMS'],
        recommendedLink: { label: 'Explore Java FullStack', to: '/courses/java-fullstack-development' },
      },
      {
        id: 'data',
        tag: 'Analytics',
        title: 'Data Science & Analytics',
        description:
          'Transform raw datasets into statistical insights, SQL pipelines, and clear visual narratives.',
        tools: ['Analytical SQL', 'Exploratory Data', 'Visualization', 'BI Dashboards'],
        recommendedLink: { label: 'Explore Data Analyst', to: '/courses/data-analyst' },
      },
      {
        id: 'robotics',
        tag: 'Systems',
        title: 'Robotics & Automation',
        description:
          'Combine C programming, control logic, sensor integration, and automated hardware workflows.',
        tools: ['C Programming', 'Control Logic', 'Automation Loops', 'System Design'],
        recommendedLink: { label: 'Explore C Programming', to: '/courses/c-programming' },
      },
    ],
  },

  learningJourney: {
    eyebrow: 'Methodology & Process',
    title: 'Learn → Build → Practice → Industry Ready',
    subtitle: 'Four clear stages moving students from classroom theory to confident execution.',
    stages: [
      {
        step: '01',
        name: 'Learn',
        headline: 'Core Concepts First',
        description:
          'Master computer science fundamentals, AI logic, and architecture without skipping the why.',
      },
      {
        step: '02',
        name: 'Build',
        headline: 'Practical Stack Projects',
        description:
          'Apply every module immediately by building APIs, UIs, AI workflows, and real apps.',
      },
      {
        step: '03',
        name: 'Practice',
        headline: 'DSA & Debugging Drills',
        description:
          'Sharpen algorithmic thinking, SQL fluency, and problem solving under real constraints.',
      },
      {
        step: '04',
        name: 'Industry Ready',
        headline: 'Career & Interview Prep',
        description:
          'Refine capstones, technical resumes, and live project walkthroughs for engineering interviews.',
      },
    ],
  },

  whyChooseUs: {
    eyebrow: 'Industry-Oriented Opportunities',
    title: 'Built Around What Tech Teams Hire For',
    subtitle: 'Focused training built around practical output.',
    items: [
      {
        id: 'curriculum',
        title: 'Industry-Aligned Stacks',
        description: 'Tracks span AI & ML, AI Agents, FullStack, Data Science, Mobile & Robotics.',
        tag: 'Relevance',
      },
      {
        id: 'projects',
        title: 'Project-First Learning',
        description: 'Graduate with verifiable builds and capstones—not just completion badges.',
        tag: 'Execution',
      },
      {
        id: 'hands-on',
        title: 'Hands-On Labs',
        description: 'Write, debug, query, and connect live services across every module.',
        tag: 'Practice',
      },
      {
        id: 'pathways',
        title: 'Clear Pathways',
        description: 'Start from Basic CS & DSA or step directly into specialized engineering tracks.',
        tag: 'Structure',
      },
      {
        id: 'career',
        title: 'Career Preparation',
        description: 'Portfolio guidance, resume clarity, and structured mock technical interviews.',
        tag: 'Readiness',
      },
    ],
  },

  placementPreview: {
    eyebrow: 'Career & Placement Support',
    title: 'Turn Technical Skill Into Interview Confidence',
    description:
      'Focused technical interview prep, portfolio coaching, and honest career guidance—with zero inflated claims.',
    points: [
      'DSA & core engineering interview drills',
      'GitHub & capstone portfolio coaching',
      'Mock technical interviews & feedback',
      'Guided role & career pathway clarity',
    ],
    ctaLabel: 'Explore Placement Support',
    ctaTo: '/placements',
  },

  // Strictly non-fabricated: leave empty until verified student testimonials are supplied.
  testimonials: [],

  about: {
    eyebrow: 'About PrathmBridge',
    title: 'Closing the Gap Between Campus & Industry.',
    intro:
      'Practical technical education designed to turn college students into confident, project-ready engineers.',
    story: {
      heading: 'Our Purpose',
      paragraphs: [
        'PrathmBridge focuses on closing a practical gap in higher education: students learn degree fundamentals but need guided practice building real software and AI systems.',
        'We unify CS fundamentals, modern development stacks, AI & automation, data systems, and career prep into clear, hands-on learning tracks.',
      ],
    },
    mission: {
      label: 'Our Mission',
      text: 'Equip students with practical engineering habits, real projects, and career confidence.',
    },
    vision: {
      label: 'Our Vision',
      text: 'Make industry-standard technical training accessible to motivated students across every campus.',
    },
    philosophy: {
      heading: 'Educational Philosophy',
      principles: [
        {
          title: 'Depth Over Memorization',
          description: 'Understand how systems, queries, and algorithms work from first principles.',
        },
        {
          title: 'Learn by Building',
          description: 'Turn every concept into working code, APIs, and applied mini-projects.',
        },
        {
          title: 'Honest Guidance',
          description: 'Real hiring readiness built on skill and execution—never shortcuts.',
        },
      ],
    },
    bridgeComparison: {
      heading: 'Campus Theory vs. Industry Standard',
      rows: [
        {
          dimension: 'Code Quality',
          campus: 'Isolated lab snippets for exams',
          industry: 'Modular apps with Git, validation & clean structure',
        },
        {
          dimension: 'Tech Stack',
          campus: 'Disconnected theory subjects',
          industry: 'Connected UI, APIs, databases, AI & deployment',
        },
        {
          dimension: 'Problem Solving',
          campus: 'Rote memorization of answers',
          industry: 'Algorithmic reasoning & live debugging',
        },
        {
          dimension: 'Career Readiness',
          campus: 'Generic academic resumes',
          industry: 'Documented portfolios & interview fluency',
        },
      ],
    },
    methodology: [
      { step: '01', title: 'Core Lectures', detail: 'Clear sessions focused on practical foundations.' },
      { step: '02', title: 'Guided Labs', detail: 'Hands-on coding tasks after every topic.' },
      { step: '03', title: 'Capstone Builds', detail: 'End-to-end projects mirroring real workflows.' },
      { step: '04', title: 'Career Reviews', detail: 'Project walkthroughs and mock interview Q&A.' },
    ],
    team: {
      showPlaceholderNote: true,
      members: [],
    },
  },

  finalCta: {
    eyebrow: 'Get Started',
    title: 'Ready to Build Industry-Ready Skills?',
    description:
      'Browse our technical programs or send an enquiry for upcoming batch guidance.',
    primaryCta: { label: 'Browse All Courses', to: '/courses' },
    secondaryCta: { label: 'Apply Now', to: '/contact' },
  },

  footer: {
    companySummary:
      'Helping college students turn academic knowledge into practical engineering skills and career readiness.',
    quickLinks: [
      { label: 'Home', path: '/' },
      { label: 'About Us', path: '/about' },
      { label: 'Courses', path: '/courses' },
      { label: 'Events & Hackathons', path: '/events' },
      { label: 'Placements', path: '/placements' },
      { label: 'Contact Us', path: '/contact' },
      { label: 'Privacy Policy', path: '/privacy-policy' },
    ],
    featuredTracks: [
      { label: 'FullStack Development', path: '/courses?category=FullStack+Development' },
      { label: 'Frontend Development', path: '/courses?category=Frontend+Development' },
      { label: 'Mobile Application', path: '/courses?category=Mobile+Application' },
      { label: 'Basic Courses & DSA', path: '/courses?category=Basic+Courses' },
      { label: 'AI, Data Science & DevOps', path: '/courses?category=Other+Specialized+Courses' },
    ],
  },
}
