export type SectionId = 'about' | 'skills' | 'experience' | 'projects' | 'education';

export interface Planet {
  id: Exclude<SectionId, 'about'>;
  label: string;
  image: string;
  x: number;      // top-left in world px
  y: number;
  size: number;
  animated?: boolean;
}

export const WORLD_W = 3126;
export const WORLD_H = 2084;

export const PLANETS: Planet[] = [
  { id: 'experience', label: 'Experience', image: 'Experience.png', x: 500, y: 200, size: 400 },
  { id: 'education', label: 'Education', image: 'Education.png', x: 1800, y: 200, size: 400 },
  { id: 'skills', label: 'Skills', image: 'Skills.png', x: 500, y: 1000, size: 400 },
  { id: 'projects', label: 'Projects', image: 'ProjectPlanetGrid.png', x: 1800, y: 1000, size: 480, animated: true },
];

export const PROFILE = {
  name: 'Khaled Gassara',
  title: 'Flutter Developer · Software Engineer',
  tagline: 'Cross-platform mobile & desktop apps, real-time systems and AI agents.',
  location: 'Sfax, Tunisia · Remote (GMT+1)',
  email: 'khaledgassara5@gmail.com',
  phone: '+216 50 424 900',
  summary:
    'Software engineer (ENSI, 2025) who ships cross-platform Flutter apps for Android and Windows, from UX to production, ' +
    'including offline-first apps with local SQLite storage, user sessions and data export. Fintech experience testing ' +
    'payment terminals at Telnet, REST APIs handling 10,000+ records a day, real-time data over WebSockets and MQTT, ' +
    '80+ automated test suites, and security scanning with SonarQube and Trivy.',
  available: 'Available for remote freelance work',
  resume: 'Khaled_Gassara_Resume.pdf',
  links: [
    { label: 'GitHub', url: 'https://github.com/KhaledGs5', icon: 'GithubLogo.png' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/khaled-gassara/', icon: 'LinkedinLogo.png' },
    { label: 'Codeforces', url: 'https://codeforces.com/profile/KhaledGs', icon: 'CodeForcesLogo.png' },
  ],
  stats: [
    { value: '10k+', label: 'API records / day' },
    { value: '80+', label: 'automated test suites' },
    { value: '600+', label: 'employees served' },
    { value: '5', label: 'engineering roles' },
  ],
};

export const SKILLS = [
  { group: 'Mobile & Desktop', icon: '📱', items: ['Flutter', 'Dart', 'Android', 'Windows', 'Drift (SQLite)', 'Offline-first', 'Camera & images', 'Geolocation', 'PDF & printing', 'CSV import/export'] },
  { group: 'APIs & Real-time', icon: '⚡', items: ['REST APIs', 'Node.js', 'Express.js', 'Django', 'Django REST', 'Flask', 'WebSockets', 'MQTT'] },
  { group: 'Data & AI', icon: '🧠', items: ['Python', 'OpenCV', 'Computer Vision', 'Machine Learning', 'Model Optimization', 'RAG', 'LLM Agents'] },
  { group: 'Security & Quality', icon: '🛡️', items: ['Payment terminal testing', 'Python test automation', 'Robot Framework', 'SonarQube', 'Trivy', 'Jenkins CI', 'GitOps'] },
  { group: 'Web & DevOps', icon: '🌐', items: ['React', 'Angular', 'TypeScript', 'Tailwind CSS', 'PostgreSQL', 'MongoDB', 'Docker', 'Kubernetes', 'AWS'] },
  { group: 'Other', icon: '🔧', items: ['Java', 'C#', 'PHP', 'SQL', 'CAN', 'LIN', 'SOME/IP', 'Unity'] },
];

export const EXPERIENCE = [
  {
    role: 'Python Developer', company: 'KPIT', short: 'KPIT', place: 'Sfax, Tunisia', period: '10/2025 – Present', logo: '', current: true,
    points: [
      'Built <b>50+</b> automated test solutions in Python covering <b>100+</b> scenarios that validate safety-critical automotive communication protocols.',
      'Set up an AI development agent with custom skills that automates <b>10+</b> development and testing tasks.',
    ],
    tags: ['Python', 'CAN', 'LIN', 'SOME/IP', 'AI Agents'],
  },
  {
    role: 'Full Stack Intern', company: 'Telnet', short: 'Telnet · Full Stack', place: 'Tunisia', period: '02/2025 – 06/2025', logo: 'TELNET.png',
    points: [
      'Built React, Node.js, Express.js and MongoDB features used by <b>600+</b> employees for resource and session management.',
      'Designed REST APIs that process <b>10,000+</b> records a day.',
    ],
    tags: ['React', 'Node.js', 'Express', 'MongoDB'],
  },
  {
    role: 'Full Stack Intern (Part-time)', company: 'Primatec Engineering', short: 'Primatec', place: 'Tunisia', period: '07/2024 – 08/2024', logo: 'Primatec.png',
    points: [
      'Built a real-time monitoring app with React, Django, WebSockets and MQTT, streaming low-latency data from <b>100+</b> connected systems.',
    ],
    tags: ['React', 'Django', 'WebSockets', 'MQTT'],
    repo: 'https://github.com/KhaledGs5/Dashboard',
  },
  {
    role: 'Test Automation Intern – Payment Terminals', company: 'Telnet', short: 'Telnet · Fintech QA', place: 'Fintech', period: '06/2024 – 07/2024', logo: 'TELNET.png',
    points: [
      'Wrote <b>30+</b> automated test suites and reusable scripts with Robot Framework and Python to validate payment transaction flows.',
      'Built multithreaded test execution that cut test time by <b>40%</b> and sped up regression cycles.',
    ],
    tags: ['Python', 'Robot Framework', 'Multithreading'],
  },
  {
    role: 'Full Stack Intern', company: 'Cristal Laboratory, ENSI', short: 'Cristal Lab', place: 'Tunisia', period: '07/2023 – 08/2023', logo: 'ENSICristal.png',
    points: ['Built a React, PHP and SQL web app with <b>20+</b> REST endpoints and its database schema.'],
    tags: ['React', 'PHP', 'SQL'],
  },
];

export const PROJECTS = [
  {
    name: 'Kreator', kind: 'AI game studio', icon: '🎮', image: '', featured: true,
    desc: 'One sentence in, a playable 3D game out. A team of specialised AI agents designs the game, writes the Godot code, paints the art, ' +
      'casts animated 3D models, play-tests every level and packages a Windows build. Godot runs every build headless and routes engine errors back ' +
      'to the agent that wrote the file; a bot play-tests levels and vision critics review real screenshots. Runs entirely on free tiers.',
    tags: ['Python', 'Multi-agent LLMs', 'Godot 4', 'Gemini', 'Groq'],
    repo: 'https://github.com/KhaledGs5/Kreator',
  },
  {
    name: 'AI Job Search Agent', kind: 'Multi-agent · RAG', icon: '🤖', image: '', featured: true,
    desc: 'Autonomous CrewAI system that finds jobs on LinkedIn, Wellfound and JSearch, scores fit with RAG over your resume, predicts ATS pass rate, ' +
      'tailors the resume per job and drafts recruiter outreach. SQLite tracker with a feedback loop.',
    tags: ['Python', 'CrewAI', 'RAG', 'Vector store', 'SQLite'],
    repo: 'https://github.com/KhaledGs5/Job_Search_Agent',
  },
  {
    name: 'AfricaRice', kind: 'Flutter · Computer vision', icon: '🌾', image: '', featured: true,
    desc: 'Cross-platform app that scans rice grains and returns quality metrics: grain counts, broken-grain %, CIELAB colour and kernel size. ' +
      'On-device image checks (brightness, Laplacian sharpness), GPS tagging and an offline-first Drift data layer. CV model at 85%+ accuracy, compressed from 2 GB to ~400 MB.',
    tags: ['Flutter', 'Dart', 'Drift', 'Python', 'Computer Vision'],
    repo: 'https://github.com/KhaledGs5/AfricaRice',
  },
  {
    name: 'Fixprostho', kind: 'Flutter · Windows & Android', icon: '🦷', image: 'FixProstho.png', featured: true,
    desc: 'Test management app delivered to a dentistry faculty, from UX to production. Student, group, test and clinical case management with a ' +
      'multi-step validation workflow, PDF report generation and printing, and CSV roster import/export so staff work fully offline.',
    tags: ['Flutter', 'Dart', 'PDF', 'CSV', 'Offline-first'],
    repo: 'https://github.com/KhaledGs5/Fixprostho',
  },
  {
    name: 'Real-time Car Dashboard', kind: 'IoT · Real-time web', icon: '🚗', image: '',
    desc: 'Graphical dashboard simulating car components, streaming live data from connected systems over MQTT and WebSockets.',
    tags: ['React', 'Django', 'MQTT', 'WebSockets'],
    repo: 'https://github.com/KhaledGs5/Dashboard',
  },
  {
    name: 'Secure CI/CD Pipeline', kind: 'DevSecOps', icon: '🔐', image: 'Jenkins.png',
    desc: 'Secure pipeline for deploying containerised apps: Jenkins builds, SonarQube static analysis, Trivy image scanning and GitOps deployment to Kubernetes.',
    tags: ['Jenkins', 'Docker', 'SonarQube', 'Trivy', 'Kubernetes'],
    repo: 'https://github.com/KhaledGs5/Secure-CI-CD-Pipeline',
  },
  {
    name: 'GenAI Customer Assistant', kind: 'LLM comparison', icon: '💬', image: '',
    desc: 'Flask app that sends one customer message to three watsonx.ai models (Llama, Granite, Mistral) and shows each model\'s summary, sentiment and suggested reply side by side.',
    tags: ['Python', 'Flask', 'watsonx.ai', 'LLMs'],
    repo: 'https://github.com/KhaledGs5/AI_Assitant',
  },
  {
    name: 'Ninga', kind: 'Game · Hand tracking', icon: '🥷', image: 'Ninga.png',
    desc: 'Unity game controlled with your fingers: a Python OpenCV tracker reads the camera and drives the game in real time.',
    tags: ['Unity', 'C#', 'Python', 'OpenCV'],
    repo: 'https://github.com/KhaledGs5/Ninga',
  },
];

export const EDUCATION = [
  { degree: 'Engineering Degree – Software Engineering', school: 'National School of Computer Science (ENSI)', period: 'Graduated 06/2025', logo: 'ENSI.png' },
  { degree: 'Preparatory Engineering Studies', school: 'Preparatory Institute for Engineering Studies of Sfax (IPEIS)', period: 'Completed 07/2022', logo: 'IPEIS.png' },
];

export const LANGUAGES = [
  { name: 'Arabic', level: 'Native' },
  { name: 'English', level: 'Fluent' },
  { name: 'French', level: 'Fluent' },
];
