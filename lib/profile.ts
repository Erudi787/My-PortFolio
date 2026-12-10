// lib/profile.ts — About copy and skill groups, shared by the home sections and any variant shell.
// Icons are not stored here (they are presentation); sections map `id` to an icon.

export interface Capability {
  id: 'backend' | 'database' | 'frontend' | 'devops';
  title: string;
  body: string;
}

export const profile = {
  name: 'Elwison Denampo',
  headline: 'Full-Stack Developer & Backend Specialist',
  location: 'Cebu, Philippines',
  bio: [
    "I'm a full-stack developer based in Cebu, Philippines. Most of my work lives on the backend — database schemas, service architecture, the API contracts that the frontend team eventually has to render. I learned by shipping things that real people use, which has the useful side-effect of making me allergic to half-finished work.",
    "I lean toward boring, durable choices — exclusion constraints over application-layer locks, audit trails before they're asked for, idempotent imports so re-runs don't become incidents. I'm currently freelancing and open to full-time roles.",
  ],
  capabilities: [
    {
      id: 'backend',
      title: 'Backend Architecture',
      body: 'NestJS, FastAPI, ASP.NET Core, AWS Lambda (Node 22). 45+ modules in production monorepos with Stripe, DocuSign, AWS S3, YouTube & Spotify APIs.',
    },
    {
      id: 'database',
      title: 'Database Design',
      body: 'PostgreSQL with Prisma + SQLAlchemy, DynamoDB with chronology GSIs. Exclusion constraints, Redis pooling, FERPA-grade audit logging.',
    },
    {
      id: 'frontend',
      title: 'Frontend Integration',
      body: 'Next.js App Router and Astro 6 SSG with TypeScript. shadcn/ui, React Query, Tailwind v4, Stripe Payment Element, and the cross-app handoff patterns to match.',
    },
    {
      id: 'devops',
      title: 'DevOps & Deployment',
      body: 'AWS CDK, Amplify Hosting, API Gateway, EventBridge cron, SSM Parameter Store. Docker, Turborepo, pnpm workspaces, Render, Sentry. Zero-downtime migrations with rollback paths baked in.',
    },
  ] satisfies Capability[],
};

export interface SkillGroup {
  id: 'frontend' | 'backend' | 'database' | 'tools';
  title: string;
  description: string;
  skills: string[];
}

export const skillGroups: SkillGroup[] = [
  {
    id: 'frontend',
    title: 'Frontend & Mobile',
    description: 'Crafting responsive, interactive, and seamless user interfaces.',
    skills: ['React', 'Next.js', 'Astro', 'TypeScript', 'TailwindCSS', 'shadcn/ui', 'React Query', 'Framer Motion', 'React Flow', 'Flutter'],
  },
  {
    id: 'backend',
    title: 'Backend & Architecture',
    description: 'Building scalable APIs, modular monoliths, and robust server logic.',
    skills: ['NestJS', 'FastAPI', 'ASP.NET Core', 'Express.js', 'Node.js', 'AWS Lambda', 'Python', 'C#', 'GraphQL', 'REST APIs', 'WebSocket', 'JWT'],
  },
  {
    id: 'database',
    title: 'Database & Cloud',
    description: 'Managing data persistence, ORMs, and cloud infrastructure.',
    skills: ['PostgreSQL', 'Prisma', 'SQLAlchemy', 'Supabase', 'Firebase', 'Redis', 'SQL Server', 'MySQL', 'DynamoDB', 'AWS CDK', 'AWS Amplify Hosting', 'API Gateway', 'EventBridge', 'SSM Parameter Store', 'AWS S3', 'Cloudflare DNS', 'Render'],
  },
  {
    id: 'tools',
    title: 'DevOps & Tools',
    description: 'Streamlining development workflows, integrations, and observability.',
    skills: ['Git & GitHub', 'Docker', 'Turborepo', 'pnpm', 'Sentry', 'Stripe', 'Stripe Payment Element', 'DocuSign', 'SendGrid', 'Clerk', 'OpenAI API', 'YouTube Data API', 'Spotify API', 'WordPress', 'Elementor', 'Jira', 'VS Code'],
  },
];
