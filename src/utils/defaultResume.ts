import {
  ResumeData,
  ResumeVersion,
  ResumeStyling,
  HeaderData,
  ResumeTemplateId,
  CreateResumeOptions,
  TemplateMetadata,
  SkillCategory,
  ExperienceItem,
  EducationItem,
  ProjectItem,
  CertificationItem,
  CustomSection,
  CoreSectionKey,
  ResumeSectionConfig,
  SocialLink,
  AIDiffPatch,
  ScoreBreakdown,
  HealthCheckResult,
  HealthCheckIssue
} from '../types/resume';

/**
 * Standard RFC4122 v4 UUID generator for unique entity identifiers
 */
export const generateUUID = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

/**
 * Professional resume template definitions and styling configurations
 */
export const RESUME_TEMPLATES: TemplateMetadata[] = [
  {
    id: 'ats-minimal',
    name: 'ATS Minimalist',
    description: 'Single-column text-focused format engineered for 99%+ ATS parser pass rates.',
    badge: 'Standard Industry',
    recommendedFor: 'Enterprise Tech, Big Tech, General Engineering & Classic ATS',
    styling: {
      fontFamily: 'sans',
      fontSize: 'md',
      margins: 'normal',
      primaryColor: '#0c8ee9',
      showIcons: true
    }
  },
  {
    id: 'modern-engineering',
    name: 'Modern Engineering',
    description: 'Technical highlight styling emphasizing tech stacks, repositories, and impact metrics.',
    badge: 'Developer Choice',
    recommendedFor: 'Full-Stack, Cloud Architects, Distributed Systems, AI Engineers',
    styling: {
      fontFamily: 'mono',
      fontSize: 'md',
      margins: 'compact',
      primaryColor: '#10b981',
      showIcons: true
    }
  },
  {
    id: 'executive',
    name: 'Executive Leadership',
    description: 'Sophisticated typography and structured layout for Directors, Staff+, and Tech Leads.',
    badge: 'Staff+ & Leadership',
    recommendedFor: 'Engineering Managers, Staff/Principal Engineers, VP/Directors',
    styling: {
      fontFamily: 'serif',
      fontSize: 'md',
      margins: 'spacious',
      primaryColor: '#6366f1',
      showIcons: false
    }
  },
  {
    id: 'one-page-clean',
    name: 'One-Page Clean',
    description: 'High-density compact layout engineered to fit dense multi-year experience onto 1 page.',
    badge: 'Single Page Density',
    recommendedFor: 'Startups, New Grads, Concise career overviews',
    styling: {
      fontFamily: 'sans',
      fontSize: 'sm',
      margins: 'compact',
      primaryColor: '#0270c7',
      showIcons: true
    }
  }
];

/**
 * Retrieve template metadata and styling for a given template ID
 */
export const getTemplateMetadata = (templateId: ResumeTemplateId = 'ats-minimal'): TemplateMetadata => {
  const found = RESUME_TEMPLATES.find((t) => t.id === templateId);
  return found || RESUME_TEMPLATES[0];
};

/**
 * Creates default styling configuration for a specified template layout
 */
export const createDefaultStyling = (templateId: ResumeTemplateId = 'ats-minimal'): ResumeStyling => {
  return { ...getTemplateMetadata(templateId).styling };
};

/**
 * Performs a deep clone of any serializable object to guarantee immutability
 */
export const deepClone = <T>(obj: T): T => {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  return JSON.parse(JSON.stringify(obj));
};

/**
 * Specialized deep clone for ResumeData ensuring strict typing and detached references
 */
export const deepCloneResume = (resume: ResumeData): ResumeData => {
  return deepClone<ResumeData>(resume);
};

/**
 * Factory for creating an empty resume with standard industry sections ready for customization.
 * Supports createEmptyResume(title, templateId) as well as legacy createEmptyResume(id, title).
 */
export const createEmptyResume = (
  titleOrId: string = 'Untitled Resume',
  templateOrTitle: ResumeTemplateId | string = 'ats-minimal',
  authorName: string = '',
  targetRole: string = ''
): ResumeData => {
  const timestamp = new Date().toISOString();
  const isTemplate = ['ats-minimal', 'modern-engineering', 'executive', 'one-page-clean'].includes(
    templateOrTitle as ResumeTemplateId
  );

  const id = isTemplate
    ? `res-${generateUUID()}`
    : titleOrId.trim() || `res-${generateUUID()}`;
  const title = isTemplate
    ? titleOrId.trim() || 'Untitled Resume'
    : (templateOrTitle as string).trim() || 'Untitled Resume';
  const templateId: ResumeTemplateId = isTemplate
    ? (templateOrTitle as ResumeTemplateId)
    : 'ats-minimal';

  const styling = createDefaultStyling(templateId);

  return {
    id,
    title,
    templateId,
    header: {
      fullName: authorName.trim(),
      email: '',
      phone: '',
      location: '',
      headline: targetRole.trim(),
      links: [
        { id: `lnk-${generateUUID()}`, platform: 'linkedin', label: 'LinkedIn', url: 'https://linkedin.com/in/', enabled: true },
        { id: `lnk-${generateUUID()}`, platform: 'github', label: 'GitHub', url: 'https://github.com/', enabled: true },
        { id: `lnk-${generateUUID()}`, platform: 'portfolio', label: 'Portfolio', url: 'https://', enabled: true }
      ]
    },
    summary: '',
    skills: [
      {
        id: `sk-${generateUUID()}`,
        category: 'Languages & Core',
        skills: []
      },
      {
        id: `sk-${generateUUID()}`,
        category: 'Frameworks & Libraries',
        skills: []
      },
      {
        id: `sk-${generateUUID()}`,
        category: 'Databases & Cloud Infrastructure',
        skills: []
      },
      {
        id: `sk-${generateUUID()}`,
        category: 'Developer Tools & DevOps',
        skills: []
      }
    ],
    experience: [],
    education: [],
    projects: [],
    certifications: [],
    customSections: [],
    styling,
    createdAt: timestamp,
    updatedAt: timestamp
  };
};

/**
 * Factory for creating a pre-populated professional sample resume tailored to each template
 */
export const createSampleResume = (
  templateId: ResumeTemplateId = 'ats-minimal',
  customTitle?: string,
  authorName?: string,
  targetRole?: string
): ResumeData => {
  const timestamp = new Date().toISOString();
  const styling = createDefaultStyling(templateId);

  // Template 1: ATS Minimalist (Alex Vance - Full Stack & AI Systems)
  if (templateId === 'ats-minimal') {
    return {
      id: `res-${generateUUID()}`,
      title: customTitle?.trim() || 'Alex Vance - Master Resume',
      templateId: 'ats-minimal',
      header: {
        fullName: authorName?.trim() || 'Alex Vance',
        email: 'alex.vance@example.com',
        phone: '+1 (555) 234-5678',
        location: 'San Francisco, CA',
        headline: targetRole?.trim() || 'Senior Full Stack & AI Systems Engineer',
        links: [
          { id: `lnk-${generateUUID()}`, platform: 'linkedin', label: 'LinkedIn', url: 'https://linkedin.com/in/alexvance', enabled: true },
          { id: `lnk-${generateUUID()}`, platform: 'github', label: 'GitHub', url: 'https://github.com/alexvance', enabled: true },
          { id: `lnk-${generateUUID()}`, platform: 'leetcode', label: 'LeetCode', url: 'https://leetcode.com/alexvance', enabled: true },
          { id: `lnk-${generateUUID()}`, platform: 'portfolio', label: 'Portfolio', url: 'https://alexvance.dev', enabled: true }
        ]
      },
      summary: 'Driven Full Stack Engineer with 4+ years of experience architecting high-concurrency Node.js and React applications, AI copilot engines, and scalable microservices. Proven track record of reducing latency by 45% and leading cross-functional teams to deploy cloud-native software serving 500k+ monthly active users.',
      skills: [
        {
          id: `sk-${generateUUID()}`,
          category: 'Languages & Core',
          skills: ['TypeScript', 'JavaScript (ES6+)', 'Python', 'Go', 'HTML5/CSS3', 'SQL']
        },
        {
          id: `sk-${generateUUID()}`,
          category: 'Frameworks & Frontend',
          skills: ['React.js', 'Next.js', 'Node.js', 'Express', 'Tailwind CSS', 'Redux Toolkit', 'GraphQL']
        },
        {
          id: `sk-${generateUUID()}`,
          category: 'Databases & Cloud',
          skills: ['PostgreSQL', 'Supabase', 'MongoDB', 'Redis', 'Docker', 'AWS (S3, EC2, Lambda)', 'Git/GitHub Actions']
        }
      ],
      experience: [
        {
          id: `exp-${generateUUID()}`,
          company: 'Vanguard Software Technologies',
          position: 'Senior Software Engineer',
          location: 'San Francisco, CA',
          startDate: '2023-01',
          endDate: 'Present',
          current: true,
          bullets: [
            'Architected and deployed microservices infrastructure using Node.js, Express, and PostgreSQL, handling 2.5M+ daily requests with 99.98% uptime.',
            'Engineered real-time AI context management system with Google Gemini LLM, boosting document extraction accuracy by 38% and reducing user friction.',
            'Led a team of 4 engineers in migrating frontend applications to Next.js and React 19, improving PageSpeed performance scores from 62 to 98.',
            'Implemented Row Level Security (RLS) and OAuth 2.0 auth workflows via Supabase, safeguarding 500k+ sensitive user records.'
          ],
          technologies: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Supabase', 'Docker']
        },
        {
          id: `exp-${generateUUID()}`,
          company: 'Apex Cloud Solutions',
          position: 'Software Developer',
          location: 'San Jose, CA',
          startDate: '2021-06',
          endDate: '2022-12',
          current: false,
          bullets: [
            'Developed responsive web interfaces using React, Redux, and Tailwind CSS, reducing user onboarding drop-off by 24%.',
            'Optimized database queries and added Redis caching layer, decreasing average API response latency from 420ms to 85ms.',
            'Integrated CI/CD pipelines with GitHub Actions for automated linting, unit testing, and zero-downtime deployment to AWS.'
          ],
          technologies: ['React', 'JavaScript', 'Node.js', 'MongoDB', 'Redis', 'AWS']
        }
      ],
      education: [
        {
          id: `edu-${generateUUID()}`,
          institution: 'University of California, Berkeley',
          degree: 'Bachelor of Science in Computer Science',
          fieldOfStudy: 'Computer Science & Artificial Intelligence',
          location: 'Berkeley, CA',
          startDate: '2017-08',
          endDate: '2021-05',
          gpa: '3.88/4.0',
          relevantCoursework: ['Data Structures & Algorithms', 'Operating Systems', 'Database Systems', 'Machine Learning', 'Computer Networks']
        }
      ],
      projects: [
        {
          id: `proj-${generateUUID()}`,
          title: 'Conversational Resume Workspace & LaTeX Compiler',
          description: 'Overleaf-style resume workspace powered by LLMs and client/server LaTeX compilation.',
          technologies: ['TypeScript', 'React', 'Node.js', 'Supabase', 'Tailwind CSS'],
          bullets: [
            'Built bi-directional JSON-to-LaTeX compiler enabling real-time preview and instant PDF export.',
            'Integrated conversational AI agent to optimize bullet points against job descriptions with 10-tier scoring breakdown.'
          ],
          githubUrl: 'https://github.com/alexvance/resume-workspace',
          liveUrl: 'https://resume-workspace-demo.vercel.app',
          startDate: '2024-02',
          endDate: '2024-04'
        },
        {
          id: `proj-${generateUUID()}`,
          title: 'Distributed Log Aggregator Engine',
          description: 'High-throughput distributed logging framework with real-time analytics streaming.',
          technologies: ['Go', 'Redis', 'Docker', 'PostgreSQL', 'Grafana'],
          bullets: [
            'Designed event-driven log ingestion pipeline capable of consuming 10,000 logs/sec with zero loss.',
            'Created intuitive dashboard for visualizing system metrics and memory usage.'
          ],
          githubUrl: 'https://github.com/alexvance/distributed-logger',
          startDate: '2023-08',
          endDate: '2023-11'
        }
      ],
      certifications: [
        {
          id: `cert-${generateUUID()}`,
          name: 'AWS Certified Solutions Architect – Associate',
          issuer: 'Amazon Web Services (AWS)',
          date: '2023-05',
          credentialId: 'AWS-ASA-99201',
          credentialUrl: 'https://aws.amazon.com/verification'
        }
      ],
      customSections: [
        {
          id: `cs-${generateUUID()}`,
          title: 'Honors & Achievements',
          enabled: true,
          items: [
            {
              id: `csi-${generateUUID()}`,
              title: '1st Place Winner – CalHacks 2021',
              subtitle: 'Built real-time audio transcript summarizer using NLP models.',
              date: '2021-10',
              bullets: ['Awarded top overall hackathon prize out of 300+ competing teams.']
            }
          ]
        }
      ],
      styling,
      createdAt: timestamp,
      updatedAt: timestamp
    };
  }

  // Template 2: Modern Engineering (Jordan Blake - Staff Cloud & AI Architect)
  if (templateId === 'modern-engineering') {
    return {
      id: `res-${generateUUID()}`,
      title: customTitle?.trim() || 'Jordan Blake - Modern Cloud & Systems Architect',
      templateId: 'modern-engineering',
      header: {
        fullName: authorName?.trim() || 'Jordan Blake',
        email: 'jordan.blake@engineer.io',
        phone: '+1 (555) 789-0123',
        location: 'Seattle, WA',
        headline: targetRole?.trim() || 'Staff Cloud Systems Architect & Distributed Infrastructure Lead',
        links: [
          { id: `lnk-${generateUUID()}`, platform: 'github', label: 'GitHub', url: 'https://github.com/jordanblake', enabled: true },
          { id: `lnk-${generateUUID()}`, platform: 'linkedin', label: 'LinkedIn', url: 'https://linkedin.com/in/jordanblake', enabled: true },
          { id: `lnk-${generateUUID()}`, platform: 'portfolio', label: 'Systems Blog', url: 'https://systems.blake.dev', enabled: true }
        ]
      },
      summary: 'Systems Architect with 8+ years specializing in distributed computing, Kubernetes operators, multi-region database replication, and high-throughput streaming systems. Track record of scaling infrastructure to 50k RPS at 99.99% availability while reducing annual cloud spend by $1.8M.',
      skills: [
        {
          id: `sk-${generateUUID()}`,
          category: 'Core Systems & Languages',
          skills: ['Go', 'Rust', 'C++', 'Python', 'TypeScript', 'SQL', 'Bash']
        },
        {
          id: `sk-${generateUUID()}`,
          category: 'Cloud, Orchestration & DevOps',
          skills: ['Kubernetes (EKS/GKE)', 'Terraform', 'Helm', 'Docker', 'AWS', 'GCP', 'ArgoCD', 'Prometheus', 'Grafana']
        },
        {
          id: `sk-${generateUUID()}`,
          category: 'Distributed Data & Messaging',
          skills: ['Apache Kafka', 'PostgreSQL', 'Redis Cluster', 'CockroachDB', 'gRPC', 'RabbitMQ']
        }
      ],
      experience: [
        {
          id: `exp-${generateUUID()}`,
          company: 'HyperScale Cloud Networks',
          position: 'Staff Infrastructure Architect',
          location: 'Seattle, WA',
          startDate: '2022-03',
          endDate: 'Present',
          current: true,
          bullets: [
            'Spearheaded multi-region Kubernetes mesh across AWS and GCP, orchestrating 120+ microservices serving 40k sustained RPS.',
            'Authored custom Kubernetes operators in Go for automated zero-downtime canary database migrations across 300+ nodes.',
            'Engineered eBPF-based observability telemetry pipeline cutting MTTR from 45 minutes to under 4 minutes.'
          ],
          technologies: ['Go', 'Kubernetes', 'eBPF', 'Terraform', 'Kafka', 'AWS']
        },
        {
          id: `exp-${generateUUID()}`,
          company: 'Nexus Realtime Data',
          position: 'Senior Distributed Systems Engineer',
          location: 'Seattle, WA',
          startDate: '2019-04',
          endDate: '2022-02',
          current: false,
          bullets: [
            'Engineered Kafka event-stream processors in Rust and Go handling 12B daily events with p99 latency under 12ms.',
            'Redesigned Redis cluster topology, slashing memory footprint by 42% and eliminating intermittent cache stampedes.'
          ],
          technologies: ['Rust', 'Go', 'Kafka', 'Redis', 'Docker']
        }
      ],
      education: [
        {
          id: `edu-${generateUUID()}`,
          institution: 'University of Washington',
          degree: 'Master of Science in Computer Science',
          fieldOfStudy: 'Distributed Systems & Cloud Computing',
          location: 'Seattle, WA',
          startDate: '2017-09',
          endDate: '2019-03',
          gpa: '3.94/4.0',
          relevantCoursework: ['Distributed Algorithms', 'Advanced Computer Architecture', 'Cloud Infrastructure Design']
        }
      ],
      projects: [
        {
          id: `proj-${generateUUID()}`,
          title: 'KubeMesh: Lightweight Service Mesh Controller',
          description: 'Open-source Envoy-based service mesh controller with zero-configuration mTLS encryption.',
          technologies: ['Go', 'Kubernetes API', 'Envoy', 'gRPC'],
          bullets: [
            'Garnered 1,400+ GitHub stars and adopted by 12 production engineering teams globally.',
            'Maintained sub-millisecond proxy overhead under high synthetic load testing.'
          ],
          githubUrl: 'https://github.com/jordanblake/kubemesh',
          startDate: '2023-01',
          endDate: '2023-06'
        }
      ],
      certifications: [
        {
          id: `cert-${generateUUID()}`,
          name: 'Certified Kubernetes Administrator (CKA)',
          issuer: 'Cloud Native Computing Foundation (CNCF)',
          date: '2022-11',
          credentialId: 'CKA-884021'
        }
      ],
      customSections: [
        {
          id: `cs-${generateUUID()}`,
          title: 'Open Source & Patents',
          enabled: true,
          items: [
            {
              id: `csi-${generateUUID()}`,
              title: 'US Patent: Adaptive Connection Multiplexing for Geo-Distributed Clusters',
              subtitle: 'Co-inventor on patent granted for dynamic edge connection pooling.',
              date: '2024-01',
              bullets: ['Licensed across 3 enterprise SaaS networking platforms.']
            }
          ]
        }
      ],
      styling,
      createdAt: timestamp,
      updatedAt: timestamp
    };
  }

  // Template 3: Executive Leadership (Marcus Vance - VP / Director of Engineering)
  if (templateId === 'executive') {
    return {
      id: `res-${generateUUID()}`,
      title: customTitle?.trim() || 'Marcus Vance - Executive Tech Leadership',
      templateId: 'executive',
      header: {
        fullName: authorName?.trim() || 'Marcus Vance',
        email: 'marcus.vance@leadership.org',
        phone: '+1 (555) 456-7890',
        location: 'New York, NY',
        headline: targetRole?.trim() || 'Vice President of Engineering & Enterprise Technology Leader',
        links: [
          { id: `lnk-${generateUUID()}`, platform: 'linkedin', label: 'LinkedIn', url: 'https://linkedin.com/in/marcusvance', enabled: true },
          { id: `lnk-${generateUUID()}`, platform: 'portfolio', label: 'Executive Portfolio', url: 'https://marcusvance.exec', enabled: true }
        ]
      },
      summary: 'Executive Engineering Leader with 14+ years scaling engineering organizations from early-stage to enterprise scale ($100M+ ARR). Managed multi-tier global teams of 80+ software engineers, data scientists, and DevOps architects with full $18M P&L responsibility. Champion of zero-trust security, engineering excellence, and customer-centric software delivery.',
      skills: [
        {
          id: `sk-${generateUUID()}`,
          category: 'Executive Leadership & Strategy',
          skills: ['Strategic Technology Roadmaps', 'P&L & Budget Management ($18M)', 'Global Team Scaling (15 to 80+)', 'Board & C-Suite Advisory', 'M&A Technical Due Diligence']
        },
        {
          id: `sk-${generateUUID()}`,
          category: 'Architecture & Governance',
          skills: ['Enterprise Cloud Migration', 'SOC 2 Type II & ISO 27001 Compliance', 'Agile & DevOps Transformation', 'Developer Velocity Engineering']
        }
      ],
      experience: [
        {
          id: `exp-${generateUUID()}`,
          company: 'Aegis Enterprise Platforms',
          position: 'Vice President of Engineering',
          location: 'New York, NY',
          startDate: '2021-08',
          endDate: 'Present',
          current: true,
          bullets: [
            'Scaled engineering organization from 28 to 85 engineers across 4 international hubs while reducing voluntary turnover to under 4%.',
            'Managed annual technology budget of $18.5M, optimizing cloud vendor contracts to capture $2.4M in recurring annual savings.',
            'Accelerated product release cadence from bi-monthly cycles to continuous daily deployments with 99.99% core platform SLA.'
          ],
          technologies: ['Executive Leadership', 'P&L Management', 'Cloud Strategy', 'Team Scaling']
        },
        {
          id: `exp-${generateUUID()}`,
          company: 'FinSphere Capital Technologies',
          position: 'Director of Software Engineering',
          location: 'New York, NY',
          startDate: '2017-03',
          endDate: '2021-07',
          current: false,
          bullets: [
            'Directed 4 engineering managers and 35 developers building institutional algorithmic trading analytics platform.',
            'Achieved full SOC 2 Type II certification 4 months ahead of schedule, enabling $45M in new enterprise contract conversions.'
          ],
          technologies: ['Fintech Infrastructure', 'Security Governance', 'Agile Leadership']
        }
      ],
      education: [
        {
          id: `edu-${generateUUID()}`,
          institution: 'Columbia University',
          degree: 'Master of Business Administration (MBA)',
          fieldOfStudy: 'Technology Strategy & Corporate Finance',
          location: 'New York, NY',
          startDate: '2014-08',
          endDate: '2016-05'
        },
        {
          id: `edu-${generateUUID()}`,
          institution: 'Cornell University',
          degree: 'Bachelor of Science in Computer Science',
          fieldOfStudy: 'Software Engineering',
          location: 'Ithaca, NY',
          startDate: '2008-08',
          endDate: '2012-05'
        }
      ],
      projects: [
        {
          id: `proj-${generateUUID()}`,
          title: 'Enterprise Architecture Modernization Blueprint',
          description: 'Authored multi-year organizational transition framework adopted by Fortune 500 financial institutions.',
          technologies: ['Enterprise Architecture', 'Cloud Governance', 'DevSecOps'],
          bullets: [
            'Delivered unified roadmap standardizing cloud governance across 14 business units.'
          ],
          startDate: '2022-01',
          endDate: '2022-12'
        }
      ],
      certifications: [
        {
          id: `cert-${generateUUID()}`,
          name: 'Executive Leadership Certificate',
          issuer: 'Harvard Business School Executive Education',
          date: '2020-09'
        }
      ],
      customSections: [
        {
          id: `cs-${generateUUID()}`,
          title: 'Advisory Roles & Keynotes',
          enabled: true,
          items: [
            {
              id: `csi-${generateUUID()}`,
              title: 'Keynote Speaker – QCon Global Software Conference',
              subtitle: 'Delivered keynote: "Scaling High-Performing Engineering Cultures During Hypergrowth"',
              date: '2023-11',
              bullets: ['Keynote attended by 2,200+ technology leaders and engineering directors.']
            }
          ]
        }
      ],
      styling,
      createdAt: timestamp,
      updatedAt: timestamp
    };
  }

  // Template 4: One-Page Clean (Elena Chen - Product & Frontend Systems)
  return {
    id: `res-${generateUUID()}`,
    title: customTitle?.trim() || 'Elena Chen - Frontend & Product Specialist',
    templateId: 'one-page-clean',
    header: {
      fullName: authorName?.trim() || 'Elena Chen',
      email: 'elena.chen@product.dev',
      phone: '+1 (555) 321-6540',
      location: 'Austin, TX',
      headline: targetRole?.trim() || 'Senior Product Engineer & Frontend Architect',
      links: [
        { id: `lnk-${generateUUID()}`, platform: 'github', label: 'GitHub', url: 'https://github.com/elenachen', enabled: true },
        { id: `lnk-${generateUUID()}`, platform: 'linkedin', label: 'LinkedIn', url: 'https://linkedin.com/in/elenachen', enabled: true },
        { id: `lnk-${generateUUID()}`, platform: 'portfolio', label: 'Portfolio', url: 'https://elenachen.design', enabled: true }
      ]
    },
    summary: 'Product-minded Frontend Engineer with 5+ years crafting intuitive, high-performance web applications using React 19, TypeScript, and design systems. Specialized in web performance optimization, accessible UI/UX, and sub-100ms interactions for high-conversion e-commerce and SaaS products.',
    skills: [
      {
        id: `sk-${generateUUID()}`,
        category: 'Frontend & UI Architecture',
        skills: ['React 19', 'Next.js 15', 'TypeScript', 'Tailwind CSS', 'Redux Toolkit', 'Zustand', 'HTML5/Canvas', 'Figma']
      },
      {
        id: `sk-${generateUUID()}`,
        category: 'Full-Stack & Tooling',
        skills: ['Node.js', 'GraphQL', 'REST APIs', 'PostgreSQL', 'Vite', 'Jest', 'Playwright', 'Web Vitals']
      }
    ],
    experience: [
      {
        id: `exp-${generateUUID()}`,
        company: 'Lumina Product Studio',
        position: 'Lead Frontend Engineer',
        location: 'Austin, TX',
        startDate: '2022-08',
        endDate: 'Present',
        current: true,
        bullets: [
          'Engineered component design system adopted across 8 applications, cutting frontend development turnaround time by 35%.',
          'Optimized Core Web Vitals across critical conversion funnels, boosting mobile checkout conversion rate by 14.2%.'
        ],
        technologies: ['React 19', 'TypeScript', 'Tailwind CSS', 'Next.js']
      },
      {
        id: `exp-${generateUUID()}`,
        company: 'Veloce Commerce Technologies',
        position: 'Frontend Developer',
        location: 'Austin, TX',
        startDate: '2020-01',
        endDate: '2022-07',
        current: false,
        bullets: [
          'Rebuilt legacy storefront using Next.js and Tailwind CSS, reducing average initial page bundle size from 1.4MB to 210KB.',
          'Implemented WCAG 2.1 AA accessibility standards, earning state government vendor compliance eligibility.'
        ],
        technologies: ['React', 'JavaScript', 'Tailwind CSS', 'GraphQL']
      }
    ],
    education: [
      {
        id: `edu-${generateUUID()}`,
        institution: 'University of Texas at Austin',
        degree: 'Bachelor of Science in Electrical & Computer Engineering',
        fieldOfStudy: 'Software Engineering & Human-Computer Interaction',
        location: 'Austin, TX',
        startDate: '2016-08',
        endDate: '2020-05',
        gpa: '3.82/4.0'
      }
    ],
    projects: [
      {
        id: `proj-${generateUUID()}`,
        title: 'CanvasMotion: Interactive Web Animation Studio',
        description: 'Browser-based timeline keyframe animator exporting pure CSS and WebGL code.',
        technologies: ['TypeScript', 'React', 'WebGL', 'Tailwind CSS'],
        bullets: [
          'Featured on Product Hunt with 600+ upvotes and 15,000 monthly active users.'
        ],
        githubUrl: 'https://github.com/elenachen/canvasmotion',
        liveUrl: 'https://canvasmotion.app',
        startDate: '2023-04',
        endDate: '2023-09'
      }
    ],
    certifications: [
      {
        id: `cert-${generateUUID()}`,
        name: 'Meta Front-End Developer Professional Certificate',
        issuer: 'Meta',
        date: '2022-03'
      }
    ],
    customSections: [],
    styling,
    createdAt: timestamp,
    updatedAt: timestamp
  };
};

/**
 * Default ordered configuration for core resume sections
 */
export const DEFAULT_CORE_SECTIONS: Omit<ResumeSectionConfig, 'order'>[] = [
  { id: 'summary', key: 'summary', title: 'Professional Summary', enabled: true },
  { id: 'skills', key: 'skills', title: 'Technical Skills', enabled: true },
  { id: 'experience', key: 'experience', title: 'Work Experience', enabled: true },
  { id: 'projects', key: 'projects', title: 'Projects', enabled: true },
  { id: 'education', key: 'education', title: 'Education', enabled: true },
  { id: 'certifications', key: 'certifications', title: 'Certifications', enabled: true }
];

/**
 * Generates initial ordered section configs combining core sections + custom sections
 */
export const createDefaultSectionOrder = (customSections: CustomSection[] = []): ResumeSectionConfig[] => {
  const core: ResumeSectionConfig[] = DEFAULT_CORE_SECTIONS.map((sec, idx) => ({
    ...sec,
    order: idx
  }));

  const custom: ResumeSectionConfig[] = customSections.map((cs, idx) => ({
    id: cs.id,
    key: 'custom',
    title: cs.title,
    enabled: cs.enabled !== false,
    order: core.length + idx,
    customSectionId: cs.id
  }));

  return [...core, ...custom];
};

/**
 * Reconciles resume.sectionOrder with existing core sections and customSections
 */
export const normalizeSectionOrder = (resume: ResumeData): ResumeSectionConfig[] => {
  const existing = resume.sectionOrder || [];
  const customMap = new Map((resume.customSections || []).map((cs) => [cs.id, cs]));
  const result: ResumeSectionConfig[] = [];
  const seenIds = new Set<string>();

  // Preserve valid existing ordered entries
  const sortedExisting = [...existing].sort((a, b) => a.order - b.order);
  for (const item of sortedExisting) {
    if (item.key === 'custom') {
      const targetId = item.customSectionId || item.id;
      const customSec = customMap.get(targetId);
      if (customSec && !seenIds.has(targetId)) {
        seenIds.add(targetId);
        result.push({
          ...item,
          id: customSec.id,
          customSectionId: customSec.id,
          title: customSec.title,
          enabled: customSec.enabled !== false && item.enabled !== false
        });
      }
    } else if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      result.push({ ...item });
    }
  }

  // Ensure any missing core sections are included
  for (const core of DEFAULT_CORE_SECTIONS) {
    if (!seenIds.has(core.id)) {
      seenIds.add(core.id);
      result.push({ ...core, order: result.length });
    }
  }

  // Ensure any newly created customSections are included
  for (const cs of resume.customSections || []) {
    if (!seenIds.has(cs.id)) {
      seenIds.add(cs.id);
      result.push({
        id: cs.id,
        key: 'custom',
        title: cs.title,
        enabled: cs.enabled !== false,
        order: result.length,
        customSectionId: cs.id
      });
    }
  }

  return result.map((sec, idx) => ({ ...sec, order: idx }));
};

/**
 * Checks whether a section has zero renderable content
 */
export const isSectionEmpty = (resume: ResumeData, section: ResumeSectionConfig): boolean => {
  switch (section.key) {
    case 'summary':
      return !resume.summary || resume.summary.trim().length === 0;
    case 'skills':
      return (
        !resume.skills ||
        resume.skills.filter((c) => c.enabled !== false && c.skills.some((s) => s.trim().length > 0)).length === 0
      );
    case 'experience':
      return !resume.experience || resume.experience.length === 0;
    case 'projects':
      return !resume.projects || resume.projects.length === 0;
    case 'education':
      return !resume.education || resume.education.length === 0;
    case 'certifications':
      return !resume.certifications || resume.certifications.length === 0;
    case 'custom': {
      const targetId = section.customSectionId || section.id;
      const custom = (resume.customSections || []).find((cs) => cs.id === targetId);
      return !custom || !custom.items || custom.items.length === 0;
    }
    default:
      return true;
  }
};

/**
 * Returns true if the section is both enabled and contains renderable data
 */
export const isSectionRenderable = (resume: ResumeData, section: ResumeSectionConfig): boolean => {
  if (!section.enabled) return false;
  if (section.key === 'custom') {
    const targetId = section.customSectionId || section.id;
    const custom = (resume.customSections || []).find((cs) => cs.id === targetId);
    if (!custom || custom.enabled === false) return false;
  }
  return !isSectionEmpty(resume, section);
};

/**
 * Returns ordered sections ready for rendering in Live Preview and LaTeX export (omits disabled & empty sections)
 */
export const getOrderedRenderableSections = (resume: ResumeData): ResumeSectionConfig[] => {
  return normalizeSectionOrder(resume).filter((section) => isSectionRenderable(resume, section));
};

/**
 * Pure state transformation: toggle visibility of any core or custom section
 */
export const toggleResumeSection = (resume: ResumeData, sectionId: string): ResumeData => {
  const cloned = deepCloneResume(resume);
  const sections = normalizeSectionOrder(cloned).map((sec) =>
    sec.id === sectionId ? { ...sec, enabled: !sec.enabled } : sec
  );
  const toggledTarget = sections.find((s) => s.id === sectionId);
  const updatedCustom = (cloned.customSections || []).map((cs) =>
    cs.id === sectionId && toggledTarget ? { ...cs, enabled: toggledTarget.enabled } : cs
  );

  return {
    ...cloned,
    customSections: updatedCustom,
    sectionOrder: sections,
    updatedAt: new Date().toISOString()
  };
};

/**
 * Pure state transformation: rename any core or custom section display heading
 */
export const renameResumeSection = (resume: ResumeData, sectionId: string, newTitle: string): ResumeData => {
  const cloned = deepCloneResume(resume);
  const cleanTitle = newTitle;
  const sections = normalizeSectionOrder(cloned).map((sec) =>
    sec.id === sectionId ? { ...sec, title: cleanTitle } : sec
  );
  const updatedCustom = (cloned.customSections || []).map((cs) =>
    cs.id === sectionId ? { ...cs, title: cleanTitle } : cs
  );

  return {
    ...cloned,
    customSections: updatedCustom,
    sectionOrder: sections,
    updatedAt: new Date().toISOString()
  };
};

/**
 * Pure state transformation: move a section up or down in render order
 */
export const moveResumeSection = (
  resume: ResumeData,
  sectionId: string,
  direction: 'up' | 'down'
): ResumeData => {
  const cloned = deepCloneResume(resume);
  const sections = normalizeSectionOrder(cloned);
  const index = sections.findIndex((s) => s.id === sectionId);
  if (index === -1) return cloned;

  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= sections.length) return cloned;

  const [moved] = sections.splice(index, 1);
  sections.splice(targetIndex, 0, moved);

  const reindexed = sections.map((sec, idx) => ({ ...sec, order: idx }));
  return {
    ...cloned,
    sectionOrder: reindexed,
    updatedAt: new Date().toISOString()
  };
};

/**
 * Pure state transformation: add a new custom section and register it in sectionOrder
 */
export const addCustomResumeSection = (
  resume: ResumeData,
  title: string = 'Publications & Awards'
): ResumeData => {
  const cloned = deepCloneResume(resume);
  const cleanTitle = title.trim() || 'Custom Section';
  const id = `cs-${generateUUID()}`;

  const newCustomSection: CustomSection = {
    id,
    title: cleanTitle,
    enabled: true,
    items: [
      {
        id: `csi-${generateUUID()}`,
        title: 'Key Achievement / Entry',
        subtitle: '',
        date: '',
        bullets: ['Describe impact, metrics, or notable recognition.']
      }
    ]
  };

  const updatedCustom = [...(cloned.customSections || []), newCustomSection];
  const currentSections = normalizeSectionOrder(cloned);
  const updatedSections: ResumeSectionConfig[] = [
    ...currentSections,
    {
      id,
      key: 'custom',
      title: cleanTitle,
      enabled: true,
      order: currentSections.length,
      customSectionId: id
    }
  ];

  return {
    ...cloned,
    customSections: updatedCustom,
    sectionOrder: updatedSections,
    updatedAt: new Date().toISOString()
  };
};

/**
 * Pure state transformation: remove a custom section and clean up sectionOrder
 */
export const removeCustomResumeSection = (resume: ResumeData, customSectionId: string): ResumeData => {
  const cloned = deepCloneResume(resume);
  const updatedCustom = (cloned.customSections || []).filter((cs) => cs.id !== customSectionId);
  const updatedSections = normalizeSectionOrder({
    ...cloned,
    customSections: updatedCustom
  });

  return {
    ...cloned,
    customSections: updatedCustom,
    sectionOrder: updatedSections,
    updatedAt: new Date().toISOString()
  };
};

export const MAX_HISTORY_SIZE = 20;

export interface HistoryStackState {
  snapshots: ResumeData[];
  pointer: number;
}

/**
 * Pure command-pattern helper: appends a new immutable snapshot, truncating
 * any discarded redo branch and capping tracked changes at MAX_HISTORY_SIZE (20).
 */
export const pushHistorySnapshot = (
  state: HistoryStackState,
  nextResume: ResumeData,
  maxChanges: number = MAX_HISTORY_SIZE
): HistoryStackState => {
  const clonedNext = deepCloneResume(nextResume);
  const sliced = state.snapshots.slice(0, state.pointer + 1);
  let nextSnapshots = [...sliced, clonedNext];

  // Keep baseline + up to maxChanges (20) granular state transitions
  const maxSnapshots = maxChanges + 1;
  if (nextSnapshots.length > maxSnapshots) {
    nextSnapshots = nextSnapshots.slice(nextSnapshots.length - maxSnapshots);
  }

  return {
    snapshots: nextSnapshots,
    pointer: nextSnapshots.length - 1
  };
};

export const stepHistoryBack = (state: HistoryStackState): HistoryStackState => {
  if (state.pointer <= 0) return state;
  return {
    ...state,
    pointer: state.pointer - 1
  };
};

export const stepHistoryForward = (state: HistoryStackState): HistoryStackState => {
  if (state.pointer >= state.snapshots.length - 1) return state;
  return {
    ...state,
    pointer: state.pointer + 1
  };
};

export interface SocialPlatformPreset {
  platform: SocialLink['platform'];
  label: string;
  placeholder: string;
  defaultUrl: string;
}

export const SOCIAL_PLATFORM_PRESETS: SocialPlatformPreset[] = [
  { platform: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/username', defaultUrl: 'https://linkedin.com/in/' },
  { platform: 'github', label: 'GitHub', placeholder: 'https://github.com/username', defaultUrl: 'https://github.com/' },
  { platform: 'leetcode', label: 'LeetCode', placeholder: 'https://leetcode.com/username', defaultUrl: 'https://leetcode.com/' },
  { platform: 'codechef', label: 'CodeChef', placeholder: 'https://codechef.com/users/username', defaultUrl: 'https://codechef.com/users/' },
  { platform: 'gfg', label: 'GeeksforGeeks', placeholder: 'https://auth.geeksforgeeks.org/user/username', defaultUrl: 'https://auth.geeksforgeeks.org/user/' },
  { platform: 'codeforces', label: 'Codeforces', placeholder: 'https://codeforces.com/profile/username', defaultUrl: 'https://codeforces.com/profile/' },
  { platform: 'portfolio', label: 'Portfolio', placeholder: 'https://yourdomain.dev', defaultUrl: 'https://' },
  { platform: 'other', label: 'Website', placeholder: 'https://example.com', defaultUrl: 'https://' }
];

export interface UrlValidationResult {
  isValid: boolean;
  normalizedUrl: string;
  reason?: string;
}

/**
 * Validates and safely normalizes user-entered profile/portfolio URLs.
 * Blocks unsafe schemes (javascript:, data:) and flags incomplete placeholders.
 */
export const validateSocialUrl = (rawUrl: string): UrlValidationResult => {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || trimmed === 'https://' || trimmed === 'http://') {
    return { isValid: false, normalizedUrl: '', reason: 'Enter a profile or website URL' };
  }

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return { isValid: false, normalizedUrl: '', reason: 'Unsafe URL protocol rejected' };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return { isValid: false, normalizedUrl: withProtocol, reason: 'Domain name is incomplete' };
    }
    // Check incomplete social base paths with no handle
    const normalizedPath = parsed.pathname.replace(/\/+$/, '');
    if (
      (parsed.hostname.includes('linkedin.com') && (normalizedPath === '/in' || normalizedPath === '')) ||
      (parsed.hostname === 'github.com' && normalizedPath === '') ||
      (parsed.hostname === 'leetcode.com' && normalizedPath === '')
    ) {
      return { isValid: false, normalizedUrl: withProtocol, reason: 'Add your profile handle after the domain' };
    }
    return { isValid: true, normalizedUrl: parsed.toString() };
  } catch {
    return { isValid: false, normalizedUrl: withProtocol, reason: 'Invalid URL format' };
  }
};

export const validateContactEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((email || '').trim());
};

export const validatePhoneNumber = (phone: string): boolean => {
  const digits = (phone || '').replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
};

/**
 * Returns enabled social links that contain valid, non-empty normalized URLs.
 */
export const getEnabledValidLinks = (header: HeaderData): SocialLink[] => {
  return (header.links || [])
    .filter((link) => link.enabled && link.url && link.url.trim().length > 0)
    .map((link) => {
      const check = validateSocialUrl(link.url);
      return check.isValid ? { ...link, url: check.normalizedUrl } : null;
    })
    .filter((item): item is SocialLink => item !== null);
};

export interface SkillCategoryPreset {
  id: string;
  category: string;
  suggestedSkills: string[];
}

export const SKILL_CATEGORY_PRESETS: SkillCategoryPreset[] = [
  { id: 'languages', category: 'Languages', suggestedSkills: ['TypeScript', 'Python', 'Go', 'SQL'] },
  { id: 'frameworks', category: 'Frameworks', suggestedSkills: ['React', 'Next.js', 'Node.js', 'Express'] },
  { id: 'cloud', category: 'Cloud', suggestedSkills: ['AWS', 'Docker', 'Kubernetes', 'Terraform'] },
  { id: 'databases', category: 'Databases', suggestedSkills: ['PostgreSQL', 'Redis', 'MongoDB', 'Supabase'] },
  { id: 'ai-ml', category: 'AI & ML', suggestedSkills: ['PyTorch', 'TensorFlow', 'LangChain', 'OpenAI API'] }
];

export interface SummaryStats {
  words: number;
  characters: number;
  readingSeconds: number;
  status: 'empty' | 'short' | 'optimal' | 'long';
}

/**
 * Computes real-time ATS summary length & readability metrics
 */
export const computeSummaryStats = (summary: string): SummaryStats => {
  const trimmed = (summary || '').trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  const characters = summary ? summary.length : 0;
  const readingSeconds = words > 0 ? Math.max(1, Math.round((words / 220) * 60)) : 0;

  let status: SummaryStats['status'] = 'empty';
  if (words > 0 && words < 25) status = 'short';
  else if (words >= 25 && words <= 85) status = 'optimal';
  else if (words > 85) status = 'long';

  return { words, characters, readingSeconds, status };
};

/**
 * Tokenizes comma-, semicolon-, or newline-separated skill tags with case-insensitive deduplication
 */
export const tokenizeSkillInput = (rawInput: string): string[] => {
  const parts = (rawInput || '')
    .split(/[,;\n]+/)
    .map((token) => token.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const skill of parts) {
    const key = skill.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(skill);
    }
  }
  return unique;
};

/**
 * Pure helper: creates a new skill category on ResumeData cleanly
 */
export const addResumeSkillCategory = (
  resume: ResumeData,
  categoryName: string,
  initialSkills: string[] = []
): ResumeData => {
  const cloned = deepCloneResume(resume);
  const cleanName = categoryName.trim() || 'Technical Skills';
  const newCategory: SkillCategory = {
    id: `sk-${generateUUID()}`,
    category: cleanName,
    skills: tokenizeSkillInput(initialSkills.join(', ')),
    enabled: true
  };
  return {
    ...cloned,
    skills: [...(cloned.skills || []), newCategory],
    updatedAt: new Date().toISOString()
  };
};

/**
 * Pure helper: renames a skill category by ID
 */
export const renameResumeSkillCategory = (
  resume: ResumeData,
  categoryId: string,
  newName: string
): ResumeData => {
  const cloned = deepCloneResume(resume);
  return {
    ...cloned,
    skills: (cloned.skills || []).map((sk) =>
      sk.id === categoryId ? { ...sk, category: newName } : sk
    ),
    updatedAt: new Date().toISOString()
  };
};

/**
 * Pure helper: deletes a skill category by ID
 */
export const removeResumeSkillCategory = (resume: ResumeData, categoryId: string): ResumeData => {
  const cloned = deepCloneResume(resume);
  return {
    ...cloned,
    skills: (cloned.skills || []).filter((sk) => sk.id !== categoryId),
    updatedAt: new Date().toISOString()
  };
};

const MONTH_ABBREVS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Formats YYYY-MM or YYYY date strings into human-readable resume dates (e.g. "2023-01" -> "Jan 2023")
 */
export const formatTimelineDate = (rawDate: string): string => {
  const trimmed = (rawDate || '').trim();
  if (!trimmed) return '';
  if (/^present$/i.test(trimmed)) return 'Present';

  const ymMatch = trimmed.match(/^(\d{4})-(\d{1,2})$/);
  if (ymMatch) {
    const year = ymMatch[1];
    const monthNum = parseInt(ymMatch[2], 10);
    if (monthNum >= 1 && monthNum <= 12) {
      return `${MONTH_ABBREVS[monthNum - 1]} ${year}`;
    }
  }
  return trimmed;
};

/**
 * Converts a date string (YYYY-MM, YYYY, or Present) to comparable numeric key YYYYMM
 */
export const toTimelineSortKey = (dateStr: string, isCurrent?: boolean): number => {
  if (isCurrent || /^present$/i.test((dateStr || '').trim())) {
    return 999912;
  }
  const trimmed = (dateStr || '').trim();
  const ym = trimmed.match(/^(\d{4})-(\d{1,2})/);
  if (ym) {
    return parseInt(ym[1], 10) * 100 + parseInt(ym[2], 10);
  }
  const y = trimmed.match(/^(\d{4})/);
  if (y) {
    return parseInt(y[1], 10) * 100 + 12;
  }
  return 0;
};

/**
 * Validates startDate <= endDate consistency cleanly
 */
export const validateDateRange = (
  startDate: string,
  endDate: string,
  current?: boolean
): { isValid: boolean; reason?: string } => {
  const startKey = toTimelineSortKey(startDate, false);
  const endKey = toTimelineSortKey(endDate, current);
  if (!startDate.trim()) {
    return { isValid: false, reason: 'Start date required' };
  }
  if (!current && !endDate.trim()) {
    return { isValid: false, reason: 'End date or Present required' };
  }
  if (startKey > 0 && endKey > 0 && startKey > endKey) {
    return { isValid: false, reason: 'Start date cannot be after end date' };
  }
  return { isValid: true };
};

/**
 * Sorts timeline entries chronologically (most recent / Present first)
 */
export const sortChronologicalDesc = <T extends { startDate: string; endDate: string; current?: boolean }>(
  items: T[]
): T[] => {
  return [...items].sort((a, b) => {
    const endDiff = toTimelineSortKey(b.endDate, b.current) - toTimelineSortKey(a.endDate, a.current);
    if (endDiff !== 0) return endDiff;
    return toTimelineSortKey(b.startDate, false) - toTimelineSortKey(a.startDate, false);
  });
};

export const STRONG_ACTION_VERBS = [
  'architected', 'accelerated', 'automated', 'built', 'created', 'cut', 'delivered',
  'designed', 'developed', 'directed', 'drove', 'engineered', 'established',
  'expanded', 'implemented', 'improved', 'increased', 'integrated', 'launched',
  'led', 'migrated', 'optimized', 'orchestrated', 'pioneered', 'reduced',
  'redesigned', 'scaled', 'slashed', 'spearheaded', 'streamlined', 'transformed'
];

export const analyzeBulletQuality = (bullet: string): { hasActionVerb: boolean; hasMetric: boolean } => {
  const trimmed = (bullet || '').trim();
  const firstWord = trimmed.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, '') || '';
  const hasActionVerb = STRONG_ACTION_VERBS.includes(firstWord);
  const hasMetric = /\d+%|\$\d+|\d+[kmb+x]|\b\d+\b/i.test(trimmed);
  return { hasActionVerb, hasMetric };
};

export const addExperienceBullet = (
  resume: ResumeData,
  expIndex: number,
  bulletText: string = 'Delivered measurable impact using scalable engineering practices.'
): ResumeData => {
  const cloned = deepCloneResume(resume);
  const target = cloned.experience[expIndex];
  if (!target) return cloned;
  target.bullets = [...target.bullets, bulletText];
  cloned.updatedAt = new Date().toISOString();
  return cloned;
};

export const moveExperienceBullet = (
  resume: ResumeData,
  expIndex: number,
  bulletIndex: number,
  direction: 'up' | 'down'
): ResumeData => {
  const cloned = deepCloneResume(resume);
  const target = cloned.experience[expIndex];
  if (!target) return cloned;
  const targetIdx = direction === 'up' ? bulletIndex - 1 : bulletIndex + 1;
  if (targetIdx < 0 || targetIdx >= target.bullets.length) return cloned;
  const [moved] = target.bullets.splice(bulletIndex, 1);
  target.bullets.splice(targetIdx, 0, moved);
  cloned.updatedAt = new Date().toISOString();
  return cloned;
};

export const removeExperienceBullet = (
  resume: ResumeData,
  expIndex: number,
  bulletIndex: number
): ResumeData => {
  const cloned = deepCloneResume(resume);
  const target = cloned.experience[expIndex];
  if (!target) return cloned;
  target.bullets = target.bullets.filter((_, idx) => idx !== bulletIndex);
  cloned.updatedAt = new Date().toISOString();
  return cloned;
};

/**
 * Master factory function supporting start from scratch or from pre-populated professional templates
 */
export const createNewResume = (options: CreateResumeOptions = {}): ResumeData => {
  const {
    title = 'Untitled Resume',
    templateId = 'ats-minimal',
    fromScratch = false,
    sampleData = true,
    authorName = '',
    targetRole = ''
  } = options;

  const created =
    fromScratch || sampleData === false
      ? createEmptyResume(title, templateId, authorName, targetRole)
      : createSampleResume(templateId, title, authorName, targetRole);

  return {
    ...created,
    sectionOrder: createDefaultSectionOrder(created.customSections)
  };
};

/**
 * Switches template ID on an existing resume and applies the target template's default styling
 */
export const switchResumeTemplate = (resume: ResumeData, newTemplateId: ResumeTemplateId): ResumeData => {
  const cloned = deepCloneResume(resume);
  const newStyling = createDefaultStyling(newTemplateId);

  return {
    ...cloned,
    templateId: newTemplateId,
    styling: {
      ...newStyling,
      // Preserve custom primary color if user explicitly modified it
      primaryColor: cloned.styling?.primaryColor || newStyling.primaryColor
    },
    updatedAt: new Date().toISOString()
  };
};

/**
 * Creates pre-populated professional sample resume (Alex Vance - Master Resume)
 * Maintained for backward compatibility with existing tests and modules
 */
export const createInitialResume = (): ResumeData => {
  return createSampleResume('ats-minimal', 'Alex Vance - Master Resume');
};

/**
 * Creates multi-version snapshots for version manager demonstration
 */
export const createInitialVersions = (baseResume: ResumeData): ResumeVersion[] => {
  const version1: ResumeVersion = {
    id: 'ver-1',
    resumeId: baseResume.id,
    versionName: 'Alex Vance - Master Resume',
    targetCompany: 'General / Master',
    targetRole: 'Senior Full Stack & AI Systems Engineer',
    resumeData: deepCloneResume(baseResume),
    score: 87,
    createdAt: '2026-10-01T10:00:00.000Z'
  };

  const version2Data: ResumeData = deepCloneResume(baseResume);
  version2Data.id = 'res-ver-2';
  version2Data.title = 'Staff AI Infrastructure Engineer (Google)';
  version2Data.header.headline = 'Staff AI Infrastructure & Cloud Systems Engineer';

  const version2: ResumeVersion = {
    id: 'ver-2',
    resumeId: baseResume.id,
    versionName: 'Staff AI Infrastructure Engineer (Google)',
    targetCompany: 'Google Cloud / Brain',
    targetRole: 'Staff AI Infrastructure Engineer',
    resumeData: version2Data,
    score: 94,
    createdAt: '2026-10-05T14:30:00.000Z'
  };

  const version3Data: ResumeData = deepCloneResume(baseResume);
  version3Data.id = 'res-ver-3';
  version3Data.title = 'Lead Frontend & Next.js Architect (Stripe)';
  version3Data.header.headline = 'Lead Frontend Architect & UI Systems Lead';

  const version3: ResumeVersion = {
    id: 'ver-3',
    resumeId: baseResume.id,
    versionName: 'Lead Frontend & Next.js Architect (Stripe)',
    targetCompany: 'Stripe',
    targetRole: 'Lead Frontend Architect',
    resumeData: version3Data,
    score: 91,
    createdAt: '2026-10-08T09:15:00.000Z'
  };

  return [version1, version2, version3];
};

/**
 * Generate readable LaTeX markup for previewing state synchrony
 */
export const generateLatexFromResume = (resume: ResumeData): string => {
  const renderableSections = getOrderedRenderableSections(resume);

  const renderSectionLatex = (section: ResumeSectionConfig): string => {
    switch (section.key) {
      case 'summary':
        return `%-----------SUMMARY-----------\n\\section{${section.title}}\n${resume.summary}`;
      case 'skills': {
        const visibleSkills = resume.skills.filter((s) => s.enabled !== false && s.skills.length > 0);
        return `%-----------TECHNICAL SKILLS-----------\n\\section{${section.title}}\n\\begin{itemize}[leftmargin=0.15in, label={}]\n${visibleSkills
          .map((s) => `  \\small{\\item{\\textbf{${s.category}}: ${s.skills.join(', ')}}}`)
          .join('\n')}\n\\end{itemize}`;
      }
      case 'experience':
        return `%-----------EXPERIENCE-----------\n\\section{${section.title}}\n\\begin{itemize}[leftmargin=0.15in, label={}]\n${resume.experience
          .map(
            (exp) => `  \\item
    \\begin{tabular*}{0.97\\textwidth}[t]{l@{\\extracolsep{\\fill}}r}
      \\textbf{${exp.company}} & ${formatTimelineDate(exp.startDate)} -- ${exp.current ? 'Present' : formatTimelineDate(exp.endDate)} \\\\
      \\textit{\\small ${exp.position}} & \\textit{\\small ${exp.location}} \\\\
    \\end{tabular*}\\vspace{-5pt}
    \\begin{itemize}
${exp.bullets.map((b) => `      \\item ${b}`).join('\n')}
    \\end{itemize}`
          )
          .join('\n\n')}\n\\end{itemize}`;
      case 'projects':
        return `%-----------PROJECTS-----------\n\\section{${section.title}}\n\\begin{itemize}[leftmargin=0.15in, label={}]\n${resume.projects
          .map((p) => {
            const links: string[] = [];
            const ghCheck = p.githubUrl ? validateSocialUrl(p.githubUrl) : null;
            const liveCheck = p.liveUrl ? validateSocialUrl(p.liveUrl) : null;
            if (ghCheck?.isValid) links.push(`\\href{${ghCheck.normalizedUrl}}{\\underline{GitHub}}`);
            if (liveCheck?.isValid) links.push(`\\href{${liveCheck.normalizedUrl}}{\\underline{Live Demo}}`);
            const techLine = p.technologies.length > 0 ? ` $|$ \\emph{${p.technologies.join(', ')}}` : '';
            const linkLine = links.length > 0 ? ` $|$ ${links.join(' $|$ ')}` : '';
            return `  \\item
    \\textbf{${p.title}}${techLine}${linkLine} \\\\${p.description ? `\n    \\textit{\\small ${p.description}} \\\\` : ''}
    \\begin{itemize}
${p.bullets.map((b) => `      \\item ${b}`).join('\n')}
    \\end{itemize}`;
          })
          .join('\n')}\n\\end{itemize}`;
      case 'education':
        return `%-----------EDUCATION-----------\n\\section{${section.title}}\n\\begin{itemize}[leftmargin=0.15in, label={}]\n${resume.education
          .map(
            (edu) => `  \\item
    \\begin{tabular*}{0.97\\textwidth}[t]{l@{\\extracolsep{\\fill}}r}
      \\textbf{${edu.institution}} & ${formatTimelineDate(edu.startDate)} -- ${formatTimelineDate(edu.endDate)} \\\\
      \\textit{\\small ${edu.degree}${edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ''}${edu.gpa ? ` (GPA: ${edu.gpa})` : ''}} & \\textit{\\small ${edu.location}} \\\\
    \\end{tabular*}${
              edu.relevantCoursework && edu.relevantCoursework.length > 0
                ? `\n    \\\\ \\small{\\textbf{Relevant Coursework:} ${edu.relevantCoursework.join(', ')}}`
                : ''
            }`
          )
          .join('\n')}\n\\end{itemize}`;
      case 'certifications':
        return `%-----------CERTIFICATIONS-----------\n\\section{${section.title}}\n\\begin{itemize}[leftmargin=0.15in, label={}]\n${resume.certifications
          .map((c) => {
            const credPart = c.credentialId ? ` [ID: ${c.credentialId}]` : '';
            const urlCheck = c.credentialUrl ? validateSocialUrl(c.credentialUrl) : null;
            const urlPart = urlCheck?.isValid ? ` -- \\href{${urlCheck.normalizedUrl}}{\\underline{Verify}}` : '';
            return `  \\small{\\item{\\textbf{${c.name}} -- ${c.issuer} (${formatTimelineDate(c.date)})${credPart}${urlPart}}}`;
          })
          .join('\n')}\n\\end{itemize}`;
      case 'custom': {
        const targetId = section.customSectionId || section.id;
        const custom = resume.customSections.find((cs) => cs.id === targetId);
        if (!custom) return '';
        return `%-----------CUSTOM SECTION-----------\n\\section{${section.title}}\n\\begin{itemize}[leftmargin=0.15in, label={}]\n${custom.items
          .map(
            (item) => `  \\item
    \\textbf{${item.title}}${item.subtitle ? ` -- \\textit{${item.subtitle}}` : ''}${item.date ? ` (${item.date})` : ''} \\\\
    \\begin{itemize}
${item.bullets.map((b) => `      \\item ${b}`).join('\n')}
    \\end{itemize}`
          )
          .join('\n')}\n\\end{itemize}`;
      }
      default:
        return '';
    }
  };

  return `%-------------------------
% Resume in LaTeX - Auto Generated by ResumeSync
% Document: ${resume.title}
% Candidate: ${resume.header.fullName}
% Updated: ${new Date(resume.updatedAt).toLocaleString()}
%-------------------------

\\documentclass[letterpaper,11pt]{article}

\\usepackage{latexsym}
\\usepackage[empty]{fullpage}
\\usepackage{titlesec}
\\usepackage{marvosym}
\\usepackage[usenames,dvipsnames]{color}
\\usepackage{verbatim}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
\\usepackage{fancyhdr}
\\usepackage[english]{babel}
\\usepackage{tabularx}

\\pagestyle{fancy}
\\fancyhf{}
\\renewcommand{\\headrulewidth}{0pt}
\\renewcommand{\\footrulewidth}{0pt}

\\addtolength{\\oddsidemargin}{-0.5in}
\\addtolength{\\evensidemargin}{-0.5in}
\\addtolength{\\textwidth}{1in}
\\addtolength{\\topmargin}{-.5in}
\\addtolength{\\textheight}{1.0in}

\\urlstyle{same}
\\raggedbottom
\\raggedright
\\setlength{\\tabcolsep}{0in}

\\begin{document}

%----------HEADING----------
\\begin{center}
    \\textbf{\\Huge \\scshape ${resume.header.fullName}} \\\\ \\vspace{1pt}
    \\small ${[
      resume.header.showPhone !== false && resume.header.phone ? resume.header.phone : '',
      resume.header.showEmail !== false && resume.header.email
        ? `\\href{mailto:${resume.header.email}}{\\underline{${resume.header.email}}}`
        : '',
      resume.header.showLocation !== false && resume.header.location ? resume.header.location : '',
      ...getEnabledValidLinks(resume.header).map(
        (lnk) => `\\href{${lnk.url}}{\\underline{${lnk.label}}}`
      )
    ]
      .filter(Boolean)
      .join(' $|$ ')}
\\end{center}

${renderableSections.map(renderSectionLatex).filter(Boolean).join('\n\n')}

\\end{document}
`;
};

export interface VersionComparisonSummary {
  versionId: string;
  versionName: string;
  targetCompany?: string;
  targetRole?: string;
  titleChanged: boolean;
  summaryChanged: boolean;
  skillsOnlyInVersion: string[];
  skillsOnlyInCurrent: string[];
  experienceDelta: number;
  projectDelta: number;
}

/**
 * Compares the current active workspace resume against a saved ResumeVersion snapshot.
 */
export const compareResumeVersions = (
  currentResume: ResumeData,
  version: ResumeVersion
): VersionComparisonSummary => {
  const versionData = version.resumeData;
  const currentSkills = new Set(
    currentResume.skills.flatMap((cat) => cat.skills.map((s) => s.trim())).filter(Boolean)
  );
  const versionSkills = new Set(
    versionData.skills.flatMap((cat) => cat.skills.map((s) => s.trim())).filter(Boolean)
  );

  const skillsOnlyInVersion = Array.from(versionSkills).filter((s) => !currentSkills.has(s));
  const skillsOnlyInCurrent = Array.from(currentSkills).filter((s) => !versionSkills.has(s));

  return {
    versionId: version.id,
    versionName: version.versionName,
    targetCompany: version.targetCompany,
    targetRole: version.targetRole,
    titleChanged: currentResume.title !== versionData.title,
    summaryChanged: currentResume.summary.trim() !== versionData.summary.trim(),
    skillsOnlyInVersion,
    skillsOnlyInCurrent,
    experienceDelta: versionData.experience.length - currentResume.experience.length,
    projectDelta: versionData.projects.length - currentResume.projects.length
  };
};

/**
 * Applies a single accepted AIDiffPatch onto a deep-cloned ResumeData snapshot.
 */
export const applyDiffPatchToResume = (resume: ResumeData, patch: AIDiffPatch): ResumeData => {
  const cloned = deepCloneResume(resume);
  const newValStr = Array.isArray(patch.newValue) ? patch.newValue.join(', ') : String(patch.newValue || '');
  const origValStr = Array.isArray(patch.originalValue)
    ? patch.originalValue.join(', ')
    : String(patch.originalValue || '');
  const sectionLower = patch.section.toLowerCase();

  if (patch.type === 'addition' && sectionLower.includes('skill')) {
    if (cloned.skills.length > 0 && newValStr.trim()) {
      const target = cloned.skills[0];
      if (!target.skills.some((s) => s.toLowerCase() === newValStr.toLowerCase())) {
        target.skills.push(newValStr.trim());
      }
    }
    cloned.updatedAt = new Date().toISOString();
    return cloned;
  }

  if (sectionLower.includes('summary') && newValStr) {
    cloned.summary = newValStr;
    cloned.updatedAt = new Date().toISOString();
    return cloned;
  }

  if (sectionLower.includes('experience')) {
    for (const exp of cloned.experience) {
      const bIdx = exp.bullets.findIndex((b) => b === origValStr);
      if (bIdx !== -1 && newValStr) {
        exp.bullets[bIdx] = newValStr;
        cloned.updatedAt = new Date().toISOString();
        return cloned;
      }
    }
  }

  if (sectionLower.includes('project')) {
    for (const proj of cloned.projects) {
      const bIdx = proj.bullets.findIndex((b) => b === origValStr);
      if (bIdx !== -1 && newValStr) {
        proj.bullets[bIdx] = newValStr;
        cloned.updatedAt = new Date().toISOString();
        return cloned;
      }
    }
  }

  return cloned;
};

/**
 * Deterministic client-side ATS score calculator mirroring ScoringService for instant offline calculation.
 */
export const computeLocalATSScore = (resume: ResumeData, jdText: string = ''): ScoreBreakdown => {
  const cleanJd = (jdText || '').toLowerCase();
  const lexicon = [
    'typescript', 'javascript', 'react', 'next.js', 'node.js', 'express',
    'python', 'go', 'rust', 'sql', 'postgresql', 'supabase', 'mongodb',
    'redis', 'docker', 'kubernetes', 'aws', 'graphql', 'ci/cd', 'microservices'
  ];
  const allSkills = resume.skills.filter((c) => c.enabled !== false).flatMap((c) => c.skills);
  const textCorpus = [
    resume.header.fullName,
    resume.summary,
    ...allSkills,
    ...resume.experience.flatMap((e) => [e.company, e.position, ...e.bullets]),
    ...resume.projects.flatMap((p) => [p.title, p.description, ...p.bullets, ...p.technologies])
  ]
    .join(' ')
    .toLowerCase();

  const targets = cleanJd.length > 20 ? lexicon.filter((k) => cleanJd.includes(k)) : lexicon.slice(0, 12);
  const matchingSkills = targets.filter((k) => textCorpus.includes(k));
  const missingSkills = targets.filter((k) => !textCorpus.includes(k));

  const kwScore = targets.length > 0 ? Math.round((matchingSkills.length / targets.length) * 100) : 0;
  const skillScore = Math.min(100, Math.round((allSkills.length / 12) * 100));
  const totalBullets = resume.experience.reduce((acc, e) => acc + e.bullets.length, 0);
  const expScore = resume.experience.length === 0 ? 0 : Math.min(100, Math.round((totalBullets / 6) * 100));
  const projectScore = Math.min(100, Math.round((resume.projects.length / 3) * 100));
  const formatScore = (resume.header.fullName ? 40 : 0) + (resume.header.email ? 35 : 0) + (resume.summary ? 25 : 0);
  const atsScore = (resume.experience.length > 0 ? 40 : 0) + (resume.education.length > 0 ? 30 : 0) + (allSkills.length > 0 ? 30 : 0);
  const summaryWords = resume.summary.trim().split(/\s+/).filter(Boolean).length;
  const readabilityScore = summaryWords >= 20 && summaryWords <= 85 ? 95 : summaryWords > 0 ? 75 : 40;
  const metricsCount = (textCorpus.match(/\b\d+(\.\d+)?%|\$\d+[\dkKmMbB]*|\b\d+(x|ms|rps|qps|k|m)\b/gi) || []).length;
  const contentScore = Math.min(100, Math.round((metricsCount / 5) * 100));
  const missingReqScore = targets.length > 0 ? Math.max(0, Math.round(100 - (missingSkills.length / targets.length) * 100)) : 100;

  const categories: ScoreBreakdown['categories'] = {
    keywordMatch: { name: 'Keyword Match', score: kwScore, maxScore: 100, weight: 0.2, explanation: `Matched ${matchingSkills.length} of ${targets.length} target keywords.` },
    skillCoverage: { name: 'Skill Density', score: skillScore, maxScore: 100, weight: 0.15, explanation: `Listed ${allSkills.length} technical skills.` },
    experienceRelevance: { name: 'Experience Impact', score: expScore, maxScore: 100, weight: 0.15, explanation: `${totalBullets} work experience bullets across ${resume.experience.length} roles.` },
    projectRelevance: { name: 'Project Evidence', score: projectScore, maxScore: 100, weight: 0.1, explanation: `${resume.projects.length} technical projects documented.` },
    formatting: { name: 'Contact & Header', score: formatScore, maxScore: 100, weight: 0.1, explanation: 'Contact header completeness check.' },
    atsCompatibility: { name: 'ATS Compatibility', score: atsScore, maxScore: 100, weight: 0.1, explanation: 'Core sections structure check.' },
    readability: { name: 'Summary Readability', score: readabilityScore, maxScore: 100, weight: 0.05, explanation: `Summary contains ${summaryWords} words.` },
    contentQuality: { name: 'Quantifiable Metrics', score: contentScore, maxScore: 100, weight: 0.1, explanation: `${metricsCount} quantified metrics detected.` },
    missingRequirements: { name: 'Requirement Alignment', score: missingReqScore, maxScore: 100, weight: 0.05, explanation: `${missingSkills.length} missing target skills.` }
  };

  const overallScore = Math.round(
    Object.values(categories).reduce((sum, cat) => sum + cat.score * cat.weight, 0)
  );

  return {
    overallScore,
    categories,
    matchingSkills,
    missingSkills,
    actionableSuggestions: []
  };
};

/**
 * Deterministic client-side resume health & duplicate skill diagnostic scanner.
 */
export const computeLocalHealthAudit = (resume: ResumeData): HealthCheckResult => {
  const issues: HealthCheckIssue[] = [];
  if (!resume.header.email.trim()) {
    issues.push({
      id: 'hc-email-missing',
      severity: 'error',
      category: 'Formatting',
      message: 'Email address is missing in resume header.',
      section: 'Header',
      fixSuggestion: 'Add a valid email address in the Visual Editor.'
    });
  }

  const seen = new Set<string>();
  const duplicates = new Set<string>();
  resume.skills.forEach((cat) => {
    cat.skills.forEach((sk) => {
      const lower = sk.trim().toLowerCase();
      if (!lower) return;
      if (seen.has(lower)) duplicates.add(sk.trim());
      else seen.add(lower);
    });
  });
  if (duplicates.size > 0) {
    issues.push({
      id: 'hc-duplicate-skills',
      severity: 'warning',
      category: 'Duplicate Skills',
      message: `Duplicate skills found: ${Array.from(duplicates).join(', ')}`,
      section: 'Skills',
      fixSuggestion: 'Click "Deduplicate Skills" to automatically clean repeated skills.'
    });
  }

  const weakPhrases = ['worked on', 'responsible for', 'helped with', 'assisted in', 'handled', 'did'];
  const weakCount = resume.experience
    .flatMap((e) => e.bullets)
    .filter((b) => weakPhrases.some((w) => b.toLowerCase().includes(w))).length;
  if (weakCount > 0) {
    issues.push({
      id: 'hc-weak-verbs',
      severity: 'warning',
      category: 'Bullet Quality',
      message: `Detected ${weakCount} bullet point(s) with weak verbs (e.g. "worked on").`,
      section: 'Experience',
      fixSuggestion: 'Upgrade with strong action verbs (Architected, Engineered, Optimized).'
    });
  }

  resume.experience.forEach((exp) => {
    if (!exp.startDate.trim()) {
      issues.push({
        id: `hc-date-${exp.id}`,
        severity: 'error',
        category: 'Dates',
        message: `Missing start date for ${exp.company || 'role'}.`,
        section: 'Experience',
        fixSuggestion: 'Set YYYY-MM start date.'
      });
    }
  });

  const totalErrors = issues.filter((i) => i.severity === 'error').length;
  const totalWarnings = issues.filter((i) => i.severity === 'warning').length;
  const totalInfos = issues.filter((i) => i.severity === 'info').length;
  const overallHealthScore = Math.max(0, 100 - totalErrors * 20 - totalWarnings * 7 - totalInfos * 2);

  return {
    overallHealthScore,
    issues,
    totalErrors,
    totalWarnings,
    totalInfos
  };
};

/**
 * Removes case-insensitive duplicate skills across all skill categories while keeping order.
 */
export const deduplicateResumeSkills = (resume: ResumeData): ResumeData => {
  const cloned = deepCloneResume(resume);
  const seen = new Set<string>();
  cloned.skills = cloned.skills.map((cat) => ({
    ...cat,
    skills: cat.skills.filter((sk) => {
      const lower = sk.trim().toLowerCase();
      if (!lower || seen.has(lower)) return false;
      seen.add(lower);
      return true;
    })
  }));
  cloned.updatedAt = new Date().toISOString();
  return cloned;
};
