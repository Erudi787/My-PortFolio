// Define types for your data
export type SkillCategory =
  | 'Language'
  | 'Framework/Library'
  | 'Database'
  | 'API/Protocol'
  | 'Cloud/DevOps'
  | 'Core Stack'
  | 'Development Environment'
  | 'Communication'
  | 'Tool'
export interface Skill {
  name: string;
  filterCategories: string[];
  description?: string;
  // Optional: proficiency: number; // 1-5 or similar
}

export interface CarouselImage {
  src: string;    // Path to the image in /public/images/project-slug/...
  alt: string;
  caption?: string; // Optional caption for each image
}

export interface Project {
  id: string;
  title: string;
  slug: string; // for URL
  year?: string; // Display year, e.g. "2026" — used as marginalia on cards & detail
  pullQuote?: string; // Optional one-line editorial pull-quote shown on the case-study page
  shortDescription: string;
  tags: string[]; // e.g., ["Next.js", "Supabase", "API Design"]
  imageUrl?: string; // Optional image for the card
  carouselImages?: CarouselImage[];
  // For detailed page
  longDescription: string;
  myRole: string;
  myRoles?: string[];
  backendFeatures: string[];
  frontendFeatures?: string[];
  challengesAndSolutions: { challenge: string; solution: string }[];
  architectureDiagramUrl?: string; // Path to diagram in /public
  githubUrl?: string;
  liveDemoUrl?: string;
  techStack: string[]; // Full tech stack list
  classDiagramUrl?: string;
  erdUrl?: string;
}

export const skillsData: Skill[] = [
  { name: "TypeScript", filterCategories: ["all", "core", "language", "frontend"] },
  { name: "JavaScript", filterCategories: ["all", "core", "language", "frontend"] },
  { name: "Node.js", filterCategories: ["all", "core", "backend"] },
  { name: "Dart", filterCategories: ["all", "core", "language"] },
  { name: "React", filterCategories: ["all", "core", "framework/library", "frontend"] },
  { name: "Next.js", filterCategories: ["all", "core", "framework/library", "frontend"] },
  { name: "Tailwind CSS", filterCategories: ["all", "core", "frontend", "framework/library", "css"] },
  { name: "Express.js", filterCategories: ["all", "core", "framework/library", "backend"] },
  { name: "Flutter", filterCategories: ["all", "core", "framework/library", "frontend"] },
  { name: "GraphQL", filterCategories: ["all", "api/protocol", "framework/library", "backend"] },
  { name: "C", filterCategories: ["all", "core", "language"] },
  { name: "C++", filterCategories: ["all", "core", "language"] },
  { name: "C#", filterCategories: ["all", "core", "language", "backend"] },
  { name: "Swift", filterCategories: ["all", "core", "language"] },
  { name: "Python", filterCategories: ["all", "core", "language", "backend"] },
  { name: "HTML5", filterCategories: ["all", "language", "frontend"] },
  { name: "CSS3", filterCategories: ["all", "frontend", "language", "css"] },
  { name: "Supabase", filterCategories: ["all", "core", "database", "backend", "cloud", "environment"] },
  { name: "MySQL", filterCategories: ["all", "core", "database", "cloud"] },
  { name: "Firebase", filterCategories: ["all", "core", "database", "backend", "cloud", "environment"] },
  { name: "REST APIs", filterCategories: ["all", "api/protocol", 'backend'] },
  { name: "Git & GitHub", filterCategories: ["all", "core", "tool", "environment"], description: "Version Control" },
  { name: "Jira", filterCategories: ["all", "core", "tool"], description: "Task Tracking & Project Management" },
  { name: "VS Code", filterCategories: ["all", "core", "environment"], description: "Primary Code Editor" },
  { name: "Android Studio", filterCategories: ["all", "core", "environment", "tool"], description: "Android Emulator" },
  { name: "Docker", filterCategories: ["all", "cloud", "cloud/devops", "tool", "environment"] },
  { name: "Discord", filterCategories: ["all", "core", "communication", "tool"], description: "Team & Community Chat" },
  { name: "Google Meet", filterCategories: ["all", "core", "communication", "tool"], description: "Video Conferencing" },
  { name: "Microsoft Teams", filterCategories: ["all", "core", "communication", "tool"], description: "Team Collaboration & Meetings" },
  { name: "Facebook Messenger", filterCategories: ["all", "core", "communication", "tool"], description: "Informal Team Communication" },
  { name: "MSAccess", filterCategories: ["all", "database", "environment"] },
  // Backend & Database (from FutureThink Edge)
  { name: "FastAPI", filterCategories: ["all", "core", "framework/library", "backend"], description: "Python Web Framework" },
  { name: "SQLAlchemy", filterCategories: ["all", "core", "database", "backend"], description: "Python ORM" },
  { name: "PostgreSQL", filterCategories: ["all", "core", "database", "backend", "cloud"] },
  { name: "Redis", filterCategories: ["all", "core", "database", "backend", "cloud"], description: "Caching & Session Store" },
  { name: "JWT Auth", filterCategories: ["all", "api/protocol", "backend"], description: "Token-based Authentication" },
  { name: "WebSocket", filterCategories: ["all", "api/protocol", "backend"], description: "Real-time Communication" },
  // AI/ML Integration
  { name: "OpenAI API", filterCategories: ["all", "api/protocol", "backend", "cloud"], description: "LLM Integration" },
  { name: "Groq API", filterCategories: ["all", "api/protocol", "backend", "cloud"], description: "Fast AI Inference" },
  // DevOps & Deployment
  { name: "Render", filterCategories: ["all", "cloud", "cloud/devops", "environment"], description: "Full-Stack Deployment" },
  // ASP.NET Core Stack (from Book Buddi)
  { name: "ASP.NET Core", filterCategories: ["all", "core", "framework/library", "backend"], description: "C# Web Framework" },
  { name: "SQL Server", filterCategories: ["all", "core", "database", "backend"], description: "Microsoft RDBMS" },
  { name: "AutoMapper", filterCategories: ["all", "tool", "backend"], description: "Object-to-Object Mapping" },
  // Additional Skills (AI.pollo)
  { name: "Vite", filterCategories: ["all", "tool", "frontend"], description: "Next Generation Frontend Tooling" },
  { name: "Framer Motion", filterCategories: ["all", "framework/library", "frontend"], description: "Production-ready Animation Library" },
  { name: "Spotipy", filterCategories: ["all", "framework/library", "backend"], description: "Python library for the Spotify Web API" },
  { name: "Spotify API", filterCategories: ["all", "api/protocol", "backend"], description: "Music Data & OAuth" },
  // Additional Skills (SchemaFlow)
  { name: "React Flow", filterCategories: ["all", "framework/library", "frontend"], description: "Node-based UI framework" },
  { name: "Zustand", filterCategories: ["all", "framework/library", "frontend"], description: "Lightweight State Management" },
  { name: "Zod", filterCategories: ["all", "tool", "frontend", "backend"], description: "TypeScript-first schema validation" },
  // LaChowOS Stack
  { name: "NestJS", filterCategories: ["all", "core", "framework/library", "backend"], description: "Progressive Node.js Framework" },
  { name: "Prisma", filterCategories: ["all", "core", "database", "backend"], description: "Next-gen Node.js ORM" },
  { name: "Clerk", filterCategories: ["all", "api/protocol", "backend", "frontend"], description: "Authentication & User Management" },
  { name: "Stripe", filterCategories: ["all", "api/protocol", "backend"], description: "Payment Processing" },
  { name: "AWS S3", filterCategories: ["all", "cloud", "cloud/devops", "backend"], description: "Cloud Object Storage" },
  { name: "SendGrid", filterCategories: ["all", "api/protocol", "backend"], description: "Email Delivery Service" },
  { name: "DocuSign", filterCategories: ["all", "api/protocol", "backend"], description: "eSignature Integration" },
  { name: "Socket.IO", filterCategories: ["all", "api/protocol", "backend", "frontend"], description: "Real-time Bidirectional Communication" },
  { name: "Turborepo", filterCategories: ["all", "tool", "cloud/devops"], description: "High-performance Monorepo Build System" },
  { name: "pnpm", filterCategories: ["all", "tool", "environment"], description: "Fast, Disk-efficient Package Manager" },
  { name: "Sentry", filterCategories: ["all", "tool", "cloud/devops"], description: "Error Monitoring & Performance Tracking" },
  { name: "shadcn/ui", filterCategories: ["all", "framework/library", "frontend"], description: "Accessible UI Component Library" },
  { name: "React Query", filterCategories: ["all", "framework/library", "frontend"], description: "Server State Management" },
  { name: "FullCalendar", filterCategories: ["all", "framework/library", "frontend"], description: "Interactive Calendar Component" },
  { name: "Recharts", filterCategories: ["all", "framework/library", "frontend"], description: "React Charting Library" },
];

export const projectsData: Project[] = [
  {
    id: "0",
    slug: "ai-pollo-mood-playlist",
    year: "2025",
    title: "AI.pollo - AI Mood Playlist Recommender",
    shortDescription: "An AI-powered mood-based music playlist recommender using the Spotify API. Built with a React/Vite frontend and a FastAPI backend.",
    imageUrl: "/images/apollo_login.jpg",
    carouselImages: [
      { src: "/images/apollo_login.jpg", alt: "Spotify Login", caption: "Secure OAuth 2.0 flow with Spotify integration." },
      { src: "/images/apollo_dashboard.jpg", alt: "User Dashboard", caption: "Personalized tracks based on mood and audio features." },
      { src: "/images/apollo_mood_detection.jpg", alt: "Mood Detection Interface", caption: "Text-based sentiment analysis or manual emotion selection." },
    ],
    tags: ["React", "FastAPI", "Python", "Spotify API", "Tailwind CSS"],
    longDescription: "AI.pollo is an AI-powered mood-based music playlist recommender that analyzes user moods manually or via text input and generates personalized Spotify recommendations based on listening history and mood profiles. It uses a curated scoring algorithm on tracks' audio features (valence, energy, tempo, danceability) to ensure optimal song matching.",
    myRole: "Full-Stack Developer",
    techStack: ["React", "Vite", "TypeScript", "Tailwind CSS", "Framer Motion", "Python", "FastAPI", "Spotipy", "Spotify OAuth 2.0"],
    backendFeatures: [
      "Spotify OAuth 2.0 flow for secure access and refresh token management.",
      "Integration with Spotify API to fetch a user's profile, top tracks, and audio features.",
      "Recommendation engine mapping moods to specific Spotify audio feature constraints (valence, energy, tempo).",
      "Dynamic scoring algorithm that sorts and filters a user's top tracks against the detected mood profile.",
      "Text-based sentiment analysis endpoint for mood detection from user prompts."
    ],
    frontendFeatures: [
      "Rich interactive dashboard using a premium, responsive glassmorphic design.",
      "Smooth micro-animations and page transitions using Framer Motion.",
      "Manual mood selector mapped to specific colors and an intuitive text input interface for sentiment analysis.",
      "Global state management for handling asynchronous Spotify API calls and authentication status."
    ],
    challengesAndSolutions: [
      {
        challenge: "Mapping abstract moods securely to concrete Spotify audio features.",
        solution: "Developed scoring logic that dynamically weighs variables like valence, energy, tempo, and danceability to accurately represent different emotional profiles."
      },
      {
        challenge: "Managing Spotify's strict OAuth 2.0 token refreshes securely.",
        solution: "Handled the authentication flow entirely in the FastAPI backend, storing tokens securely via cookies and bridging them to the frontend context."
      },
      {
        challenge: "Creating a visually cohesive music platform theme.",
        solution: "Implemented a fully dynamic glassmorphic interface with vibrant neon accents and Framer Motion micro-interactions that elevate the perceived brand quality."
      }
    ],
    githubUrl: "https://github.com/Erudi787/apollo",
    liveDemoUrl: "https://ai-pollo.vercel.app",
  },
  {
    id: "1",
    slug: "futurethink-edge",
    year: "2025",
    pullQuote: "Built for students whose attention isn't always available — adaptive AI across three providers, engineered for 3,000+ concurrent users, FERPA-grade audit logs.",
    title: "FutureThink Edge - AI-Powered Adaptive Learning Platform",
    shortDescription: "A production EdTech platform for students with ADHD and learning differences, featuring AI-powered adaptive learning, multi-role portals, and real-time collaboration.",
    imageUrl: "/images/futurethink-thumbnail.png",
    carouselImages: [
      { src: "/images/futurethink_dashboard.png", alt: "Student Dashboard", caption: "Personalized student dashboard with progress tracking." },
      { src: "/images/futurethink_classroom.png", alt: "AI Classroom", caption: "AI-powered interactive learning classroom." },
      { src: "/images/futurethink_braingym.png", alt: "Brain Gym", caption: "Gamified brain training exercises." },
    ],
    tags: ["FastAPI", "Next.js", "PostgreSQL", "Redis", "OpenAI API", "WebSocket", "TypeScript", "Python"],
    longDescription: "FutureThink Edge is a comprehensive AI-powered adaptive learning platform specifically designed for students with ADHD and learning differences. The platform is engineered for 3,000+ concurrent users across multiple roles (Students, Teachers, Parents, Admins, Organizations) with features including AI-powered tutoring, real-time collaboration, gamification, mental health monitoring, and advanced analytics. Fully deployed on Render with PostgreSQL database and Redis caching.",
    myRole: "Full-Stack Developer",
    myRoles: [
      "Backend Developer",
      "Database Administrator",
      "DevOps Engineer",
      "AI Integration Specialist",
    ],
    techStack: ["FastAPI", "Python", "Next.js 15.3", "TypeScript", "PostgreSQL", "SQLAlchemy ORM", "Redis", "OpenAI API", "Groq API", "WebSocket", "JWT Auth", "Render", "Sentry", "Tailwind CSS"],
    backendFeatures: [
      "Built 40+ RESTful API endpoints using FastAPI handling authentication, learning sessions, analytics, and admin functions.",
      "Designed and implemented 42+ database models with SQLAlchemy ORM supporting complex role-based relationships.",
      "Developed JWT authentication system with role-based access control (RBAC) for 5 user types (Student, Teacher, Parent, Admin, Organization).",
      "Implemented Redis caching strategy with connection pooling (pool size: 20, max overflow: 40) sized for 3,000+ concurrent users.",
      "Created WebSocket server with room-based broadcasting for real-time collaboration and notifications.",
      "Built 25+ database migration scripts ensuring zero-downtime production deployments.",
      "Integrated 3 AI providers (OpenAI, Groq, Google Gemini) with orchestration layer for optimal performance.",
      "Developed audit logging system for FERPA, COPPA, and GDPR compliance.",
      "Created rate limiting and security measures preventing account enumeration and brute-force attacks.",
    ],
    frontendFeatures: [
      "Integrated backend APIs with existing Next.js 15.3 frontend components using TypeScript.",
      "Connected database endpoints to UI components for seamless data flow and state management.",
      "Adjusted UI/UX elements using Tailwind CSS v4 to improve user experience and visual consistency.",
      "Modified existing React hooks and components to support new backend functionality.",
    ],
    challengesAndSolutions: [
      {
        challenge: "Engineering for 3,000+ concurrent users without performance degradation.",
        solution: "Implemented Redis caching with multiple cache layers (SmartCache, AnalyticsCache, AICache), configured database connection pooling with pool size of 20 and max overflow of 40, and optimized database queries."
      },
      {
        challenge: "Managing complex role-based access across 5 different user types with varying permissions.",
        solution: "Designed a comprehensive RBAC system with JWT tokens, middleware-based permission checks, and database-level row security for sensitive data."
      },
      {
        challenge: "Integrating multiple AI providers while maintaining consistent response quality.",
        solution: "Built an AI orchestration layer that dynamically selects providers based on availability, cost, and latency. Optimized LLM prompts for the AI Classroom to improve student engagement."
      },
      {
        challenge: "Ensuring zero-downtime deployments with database schema changes.",
        solution: "Created 25+ incremental migration scripts with rollback capabilities, tested migrations in staging environment before production deployment."
      },
      {
        challenge: "Real-time collaboration features across multiple user sessions.",
        solution: "Implemented WebSocket server with room-based broadcasting, allowing targeted notifications and live updates without overwhelming the server."
      }
    ],
    liveDemoUrl: "https://www.futurethinkedge.org",
  },
  {
    id: "2",
    slug: "bsdoc-health-platform",
    year: "2024",
    title: "BSDOC - Personal Health Management Platform",
    shortDescription: "A comprehensive platform for health record management, OTC suggestions, and doctor appointments.",
    imageUrl: "/images/bsdoc-thumbnail.jpg",
    tags: ["Next.js", "Supabase", "TypeScript", "Tailwind CSS", "API Design", "Auth"],
    longDescription: "BSDOC is a multifaceted health management system designed to empower users with tools for personal health tracking, symptom analysis for over-the-counter medication suggestions, and a seamless interface for scheduling and managing doctor appointments. The platform serves distinct roles for general users (patients), doctors, and administrators.",
    myRole: "Team Leader",
    myRoles: [
      "Project Manager",
      "Backend Developer",
      "Database Administrator",
    ],
    techStack: ["Next.js (API Routes)", "Supabase (PostgreSQL, Auth, Storage, Realtime)", "TypeScript", "Tailwind CSS", "Framer Motion", "Vercel", "Github"],
    backendFeatures: [
      "Secure user authentication (email/password, OAuth) and role-based access control (RBAC).",
      "RESTful API development for CRUD operations on profiles, medical records, appointments, etc.",
      "Database schema design and management using Supabase (PostgreSQL).",
      "Real-time notification system for appointment updates and verifications.",
      "Backend logic for doctor verification workflow, including secure file uploads for PRC IDs.",
      "Admin panel APIs for user management, content management, and platform analytics.",
      "Integration with an external AI service for symptom analysis (conceptual for this project example).",
    ],
    challengesAndSolutions: [
      {
        challenge: "Implementing a robust and secure multi-tenant authentication and authorization system for varying user roles (patients, doctors, admins).",
        solution: "Utilized Supabase Authentication for user management and JWT handling. Implemented role checks in Next.js middleware for route protection and leveraged Supabase Row Level Security (RLS) policies to enforce data access restrictions at the database level."
      },
      {
        challenge: "Designing a scalable system for managing doctor availability and appointment bookings, preventing conflicts.",
        solution: "Developed API endpoints for doctors to define their availability slots. Implemented transactional logic (or careful sequencing of operations) for booking appointments to ensure that a time slot is confirmed only if available, reducing the likelihood of double bookings."
      }
    ],
    architectureDiagramUrl: "/images/project-bsdoc-architecture.png",
    githubUrl: "https://github.com/mantequilla45/bsdoc",
    liveDemoUrl: "https://bsdoc-project.vercel.app"
  },
  {
    id: "3",
    slug: "schemaflow",
    year: "2025",
    title: "SchemaFlow - Interactive Schema Visualizer",
    shortDescription: "An interactive visualizer that turns SQL DDL and JSON payloads into live ERD diagrams using React Flow.",
    imageUrl: "/images/schemaflow_thumbnail.png",
    carouselImages: [
      { src: "/images/schemaflow_editor.png", alt: "SchemaFlow Editor", caption: "SQL/JSON input editor with instant visualization." },
      { src: "/images/schemaflow_canvas.png", alt: "Interactive Canvas", caption: "Interactive React Flow canvas with Dagre auto-layout." },
      { src: "/images/schemaflow_customization.png", alt: "Node Customization", caption: "Custom color palettes and multi-theming engine." },
    ],
    tags: ["React", "TypeScript", "React Flow", "Tailwind CSS", "Zustand"],
    longDescription: "SchemaFlow is an interactive schema visualizer that seamlessly turns SQL DDL statements and JSON payloads into live Entity Relationship Diagrams (ERD) and nested object structure diagrams. Powered by React Flow and Dagre, it dynamically lays out highly complex connections, drawing edges specifically from field-to-field rather than node-to-node, giving developers an instant visual map of their database schemas.",
    myRole: "Frontend Developer",
    techStack: ["React", "Vite", "TypeScript", "React Flow", "TailwindCSS", "CodeMirror 6", "Zustand", "Zod", "Dagre", "Lucide React"],
    backendFeatures: [],
    frontendFeatures: [
      "Dynamic parsing of SQL `CREATE TABLE` / `ALTER TABLE` statements and complex JSON API responses.",
      "Field-level edge connections perfectly mapping relationships such as foreign keys.",
      "Robust Dagre layout physics gracefully handling self-referencing relationships.",
      "Custom node palettes, multi-theming engine, and full undo/redo canvas history via Zustand.",
      "Native bounding-box image export (PNG, JPEG, SVG) of the generated visual graph.",
      "Drag & drop upload functionality for .sql and .json files with auto-mode switching.",
    ],
    challengesAndSolutions: [
      {
        challenge: "Silently failing edges due to mismatched Handle IDs in React Flow.",
        solution: "Identified uppercase resolution issues in the SQL parser and ensured all dynamically generated target/source node handles corresponded perfectly with parsed edge references."
      },
      {
        challenge: "Algorithm failures on Dagre when users established self-referential connections (Cyclic Graphs).",
        solution: "Passed greedy acyclic modes into Dagre's physics engine to prevent layout crashes, allowing graph computations to proceed safely."
      },
      {
        challenge: "Saving custom user configurations and non-standard graph states across sessions.",
        solution: "Created derived data serialization in Zustand, binding user palettes and graph configurations safely into localStorage."
      }
    ],
    githubUrl: "https://github.com/Erudi787/schemaflow",
    liveDemoUrl: "https://schemaflow-pi.vercel.app"
  },
  {
    id: "4",
    slug: "book-buddi",
    year: "2024",
    title: "Book Buddi - Library Management System",
    shortDescription: "A comprehensive web-based Library Management and Book Catalogue System built with ASP.NET Core and Razor Pages, featuring clean 3-tier architecture.",
    imageUrl: "/images/bookbuddi-thumbnail.png",
    carouselImages: [
      { src: "/images/bookbuddi_catalogue.png", alt: "Book Catalogue", caption: "Browse comprehensive book information with detailed metadata." },
      { src: "/images/bookbuddi_admin.png", alt: "Admin Panel", caption: "Secure admin panel for catalogue management." },
      { src: "/images/bookbuddi_reports.png", alt: "Reports Module", caption: "Comprehensive reporting for borrowing activity and inventory." },
    ],
    tags: ["ASP.NET Core", "C#", "SQL Server", "Entity Framework", "Razor Pages", "Clean Architecture"],
    longDescription: "Book Buddi is a comprehensive web-based Library Management System designed for both general users and administrators. It provides a complete solution for library operations including book cataloguing, borrowing management, notifications, and comprehensive reporting. Built using ASP.NET Core 9.0 with a clean 3-tier N-layer architecture following the ASI (Abstraction-Service-Interface) pattern.",
    myRole: "Team Leader",
    myRoles: [
      "Project Manager",
      "Backend Developer",
      "Database Administrator",
    ],
    techStack: ["ASP.NET Core 9.0", "C#", "Razor Pages", "Entity Framework Core 9.0", "SQL Server", "AutoMapper", "Identity Authentication", "Repository Pattern", "Unit of Work Pattern"],
    backendFeatures: [
      "Clean 3-tier N-layer architecture following ASI (Abstraction-Service-Interface) pattern.",
      "Repository Pattern and Unit of Work Pattern for data access abstraction and transaction management.",
      "Entity Framework Core 9.0 with migration-based schema management.",
      "ASP.NET Core Identity for secure authentication with role-based access control (Admin/Member).",
      "AutoMapper for clean object-to-object mapping between entities and DTOs.",
      "Comprehensive audit trail system tracking CreatedBy, CreatedTime, UpdatedBy, UpdatedTime.",
      "RESTful API design for CRUD operations on books, members, and borrowing records.",
      "Reporting module with borrowing activity, inventory, member reports, and lost books tracking.",
      "Notification system for book request updates, due date reminders, and overdue alerts.",
    ],
    frontendFeatures: [
      "Razor Pages for server-side rendered UI with clean separation of concerns.",
      "Advanced search functionality for quick book discovery.",
      "Secure admin panel with authentication-protected routes.",
      "Book catalogue management interface (list, add, edit, delete).",
      "User-friendly borrowing and return workflow.",
      "Notification dropdown panel and dedicated notifications page.",
    ],
    challengesAndSolutions: [
      {
        challenge: "Implementing a scalable and maintainable architecture for a growing library system.",
        solution: "Adopted clean 3-tier N-layer architecture with Repository and Unit of Work patterns, ensuring separation of concerns and easy testability."
      },
      {
        challenge: "Managing complex database relationships between books, members, borrowing records, and notifications.",
        solution: "Used Entity Framework Core with Fluent API configurations for precise relationship mapping and migration-based schema management."
      },
      {
        challenge: "Ensuring data integrity and tracking changes for audit compliance.",
        solution: "Implemented comprehensive audit trail pattern with automatic tracking of CreatedBy, CreatedTime, UpdatedBy, and UpdatedTime on all entities."
      },
      {
        challenge: "Coordinating team development with multiple contributors working on different features.",
        solution: "Established Gitflow-inspired workflow with feature branches, pull request reviews, and clear commit guidelines for accountability."
      },
    ],
    githubUrl: "https://github.com/Erudi787/book-buddi",
  },
  {
    id: "5",
    slug: "sync-task-collaboration",
    year: "2023",
    title: "Sync() – Personal Task and Collaboration Web App",
    shortDescription: "A centralized web platform for managing personal tasks, collaborating with colleagues, and maintaining customizable user profiles.",
    imageUrl: "/images/sync_landing.png",
    carouselImages: [
      { src: "/images/sync_landing.png", alt: "Landing Page View", caption: "Login/Registration Modals." },
      { src: "/images/sync_about.png", alt: "About Page View", caption: "What The Project is About." },
      { src: "/images/sync_home.png", alt: "Home Page View", caption: "Home Page With Projects." },
      { src: "/images/sync_account.png", alt: "User Account Page View", caption: "User can view/edit their details." },
      { src: "/images/sync_taskmanager.png", alt: "Task Manager Page View", caption: "Task Manager and Meeting List." },
      { src: "/images/sync_documentpage.png", alt: "Document Page View", caption: "Document View for Collaboration." },
    ],
    tags: ["Next.js", "Firebase", "Firestore", "Typescript", "Tailwind CSS", "Auth"],
    longDescription: "Sync() was designed as a productivity-focused platform to help users manage daily tasks, collaborate with teammates via a colleague linking system, and maintain editable user profiles. It features categorized task management (To Do, Work In Progress, Completed), meeting tracking, and interactive modals for user actions. The interface is highly dynamic, prioritizing responsive user feedback and real-time updates.",
    myRole: "Team Leader",
    myRoles: [
      "Project Manager",
      "Full-stack Developer",
      "Database Administrator",
    ],
    techStack: ["Next.js", "React", "Firebase Authentication", "Firestore", "Firebase Storage", "TypeScript", "Tailwind CSS", "Node.js", "RESTful APIs", "Vercel", "GitHub"],
    backendFeatures: [
      "User registration/login with Firebase Authentication.",
      "Profile information and image storage using Firestore and Firebase Storage.",
      "Task data management with real-time syncing per user.",
      "API routes for colleague linking and base detail retrieval using Firebase Admin SDK.",
    ],
    frontendFeatures: [
      "Fully responsive task board with status-based grouping.",
      "Modals for add/edit/delete confirmation with animations.",
      "Editable profile section with preview for name, gender, date of birth, and display photo.",
      "Dynamic UI updates upon task creation and profile modification.",
    ],
    challengesAndSolutions: [
      {
        challenge: "Ensuring new display pictures reflected immediately before being saved.",
        solution: "Used URL.createObjectURL() to preview image uploads locally and only committed them to Firebase Storage upon saving."
      },
      {
        challenge: "Avoiding global refreshes on task addition or updates.",
        solution: "Implemented onSnapshot listeners from Firestore for live data syncing without reloading the page."
      },
      {
        challenge: "Preventing colleagues from seeing each other’s data",
        solution: "Filtered all data queries using user.uid and enforced access control rules in both the client and Firestore queries"
      },
    ],
    architectureDiagramUrl: "/images/project-sync-architecture.png",
    githubUrl: "https://github.com/mantequilla45/Sync",
  },
  {
    id: "6",
    slug: "wildchat-chatting-app",
    year: "2022",
    title: "Wildchat - Campus-Based Real-Time Chat Application",
    shortDescription: "A campus-exclusive desktop chat application built using Windows Forms in C#. It allows students to connect through real-time private messaging in a familiar and lightweight interface.",
    imageUrl: "/images/wildchat_login.png",
    carouselImages: [
      { src: "/images/wildchat_home.png", alt: "Landing Page View", caption: "Login/Registration Modals." },
      { src: "/images/wildchat_login.png", alt: "About Page View", caption: "What The Project is About." },
      { src: "/images/wildchat_register.png", alt: "Home Page View", caption: "Home Page With Projects." },
      { src: "/images/wildchat_account.png", alt: "User Account Page View", caption: "User can view/edit their details." },
      { src: "/images/wildchat_chat.png", alt: "Task Manager Page View", caption: "Task Manager and Meeting List." },
    ],
    tags: ["Windows Forms", ".NET", "SQL", "SSMS", "C#"],
    longDescription: "Wildchat was initially envisioned as a dating app tailored specifically for the lively Wildcats/Teknoys community, WildChat has transformed into an exclusive chatting platform for Wildcats. Providing a secure, enjoyable, and user-friendly environment, this app will allow students to engage in meaningful conversations, cultivate friendships, and foster connections within our school's network.",
    myRole: "Solo / Full-Stack Developer",
    techStack: ["Windows Forms", ".NET", "SQL", "C#", "Microsoft SQL Server (SSMS)"],
    backendFeatures: [
      "Integrated a basic messaging system that allowed simulated real-time communication.",
      "Utilized SQL Server Management Studio (SSMS) to manage user data and chat history.",
      "Implemented a basic user authentication",
    ],
    frontendFeatures: [
      "Designed and implemented a desktop-based chat interface using Windows Forms and C#.",
      "Created a simple message send/receive simulation to mimic chat flow for development.",
      "Disabled user interaction in display fields (RichTextBox) to enhance UI clarity and prevent input conflicts.",
      "Handled edge cases such as message duplication and button-triggered vs. Enter-key interactions.",
    ],
    challengesAndSolutions: [
      {
        challenge: "Preventing user interaction with the RichTextBox.",
        solution: "Disabled it and changed appearance using [ReadOnly = true] and setting [BackColor] to match form."
      },
      {
        challenge: "Message duplication or delayed appearance.",
        solution: "Added checks to differentiate between Enter key and button click."
      },
      {
        challenge: "Simulating message reception from another user.",
        solution: "Used [Timer] or delayed method to insert and display a mock response"
      },
      {
        challenge: "Cursor still appearing on message display box.",
        solution: "Managed focus behavior and made RichTextBox uneditable but readable."
      },
      {
        challenge: "Database connectivity setup errors.",
        solution: "Used parameterized SQL queries and proper connection string from SSMS."
      },
      {
        challenge: "Deployment for testing on other machines.",
        solution: "Generated .exe file with local DB connection or backup SQL script."
      }
    ],
    classDiagramUrl: "/images/wildchat_cd.png",
    erdUrl: "/images/wildchat_erd.png",
    githubUrl: "https://github.com/Erudi787/WildChat---Campus-Based-Real-Time-Chat-Application--Unfinished",
  },
  {
    id: "7",
    slug: "rmmd-podcast",
    year: "2026",
    pullQuote: "Five thumbnail sources, one cron, zero stale builds — a podcast site that ships new episodes within 24 hours, hands-off.",
    title: "Rena Malik MD Podcast — Auto-Updating Site on AWS",
    shortDescription: "A static podcast site for a 2.9M-subscriber urology channel — Astro frontend on AWS Amplify, CDK-managed Lambda + DynamoDB backend, cron-driven RSS ingestion, and a multi-source fallback chain that resolves a per-episode thumbnail for 326 episodes.",
    imageUrl: "/images/rmmd-podcast-thumbnail.png",
    carouselImages: [
      { src: "/images/rmmd-podcast_home.png", alt: "Home page hero + Latest Episode feature", caption: "Home page — show-cover hero, Latest Episode feature, real-time fuzzy search, and the 'All Episodes' archive in a 3-column grid with visual pagination." },
      { src: "/images/rmmd-podcast_grid.png", alt: "Episode archive grid", caption: "326 episode cards — each shows a unique thumbnail resolved at build time from YouTube, Spotify, Megaphone, or a Spotify-embed scrape; falls back to the show cover only as a last resort." },
      { src: "/images/rmmd-podcast_episode.png", alt: "Individual episode page with tabbed content", caption: "Per-episode page — About / Timestamps / Article / Sponsors / Connect / Transcript tabs. Timestamps are clickable and deep-link into YouTube at the exact second." },
      { src: "/images/rmmd-podcast_listenon.png", alt: "Listen On buttons with per-episode deep links", caption: "Platform buttons deep-link to THIS episode on YouTube, Spotify, and Apple Podcasts — not the show's channel page — using each platform's per-episode URL resolved at build time." },
    ],
    architectureDiagramUrl: "/images/rmmd-podcast_architecture.svg",
    tags: ["Astro", "TypeScript", "AWS Lambda", "AWS CDK", "DynamoDB", "Amplify Hosting"],
    longDescription: "A static podcast site for Dr. Rena Malik, the world's most-followed urologist (2.9M YouTube subscribers, 600M+ views). The site replaces a third-party podcast hosting page and is fully self-driving: it pulls Doc's Megaphone RSS feed daily via a cron Lambda, upserts episodes into DynamoDB, then triggers an Amplify rebuild via a webhook URL stored in AWS SSM Parameter Store. New episodes appear on the live site within 24 hours without any human action. The frontend is built with Astro (static SSG) and deployed to AWS Amplify behind a custom domain via Cloudflare DNS. The most technically interesting part is the per-episode thumbnail resolution chain: with 326 episodes spread across YouTube (not always synced to the podcast schedule), Spotify (where the Web API hides most per-episode art), Megaphone (which has custom uploads for only ~9 episodes), and Apple (which doesn't surface per-episode art at all), getting a unique thumbnail for every card required a 5-tier fallback chain — including a parallel scrape of Spotify's embed pages to extract image URLs that the Web API doesn't return.",
    myRole: "Full-Stack Developer & Infrastructure Engineer",
    myRoles: [
      "Frontend Developer — Astro 6 SSG site, React islands, Tailwind v4, ARIA tabs, fuzzy search via Fuse.js",
      "Backend Developer — 4 AWS Lambdas (RSS ingestion, list, get, hit-counter), all bundled via esbuild + NodejsFunction",
      "Infrastructure Engineer — AWS CDK (TypeScript) defining DynamoDB schema, GSI, IAM, HTTP API, EventBridge cron",
      "Integration Engineer — YouTube Data API v3, Spotify Web API (Client Credentials), Apple iTunes Lookup, Substack RSS",
      "Data Engineer — multi-source per-episode thumbnail resolution chain with build-time parallel fetch + bounded concurrency",
      "DevOps — Cloudflare DNS, Amplify Hosting, SSM Parameter Store for runtime secrets, cost-optimized to stay within free tier",
    ],
    techStack: [
      "Astro", "TypeScript", "React", "Tailwind CSS", "Fuse.js",
      "AWS CDK", "AWS Lambda", "AWS DynamoDB", "AWS API Gateway", "AWS EventBridge",
      "AWS Amplify Hosting", "AWS SSM Parameter Store", "AWS CloudFront", "Cloudflare DNS",
      "Node.js 22", "esbuild", "pnpm workspaces",
      "YouTube Data API v3", "Spotify Web API", "Apple iTunes Lookup API",
      "Megaphone RSS", "Substack RSS",
    ],
    backendFeatures: [
      "CDK-defined infrastructure: DynamoDB table with GSI for chronological queries, 4 Lambda functions, HTTP API with CORS, EventBridge cron rule, IAM-scoped permissions, and SSM Parameter Store integration — all reproducible from a single `cdk:deploy`.",
      "Daily RSS ingestion Lambda parses Megaphone's feed (326 episodes), captures per-episode `<itunes:image>` artwork when present, and upserts to DynamoDB via batched BatchWriteCommand (25 items per call).",
      "Auto-rebuild pipeline: after a successful ingest, the Lambda reads an Amplify build-webhook URL from SSM Parameter Store (SecureString) and POSTs to it. The URL stays out of git and CloudFormation outputs — set once via `aws ssm put-parameter`.",
      "GSI-backed `/episodes` endpoint returns all 326 episodes newest-first in a single query, cached by CloudFront for 5 minutes with a 1-day stale-while-revalidate window.",
      "Per-episode `/episodes/{id}` endpoint reads from DynamoDB by partition key for sub-100ms cold-start responses.",
      "All Lambdas run on Node.js 22 (latest LTS), bundled by esbuild for minimal cold-start size, with structured JSON logging for CloudWatch debug.",
    ],
    frontendFeatures: [
      "326 statically-generated episode pages, each rendered at build time with full SEO metadata, Open Graph tags, and `PodcastEpisode` schema.org JSON-LD.",
      "5-tier thumbnail resolution chain per episode: YouTube playlist enumeration → Spotify Web API → Megaphone RSS `<itunes:image>` → Spotify embed-page scrape → show cover fallback. Each tier is bounded-concurrency-parallel and degrades gracefully if its API credentials aren't set.",
      "Per-episode deep links: YouTube `watch?v=<id>` URLs resolved at build time, Apple Podcasts URLs from iTunes Lookup (with `?i=<trackId>` deep-link), Spotify episode URLs from Web API.",
      "Clickable timestamps in the Timestamps tab — each one opens the corresponding YouTube video at the exact second via `&t=<seconds>s`.",
      "Fuzzy episode search via Fuse.js with 150ms debounce, real-time filtering as the user types, and 'Show all' progressive disclosure.",
      "SEO-neutral visual pagination: all 326 episode cards stay in the rendered HTML (so Google's crawler still discovers every episode link), CSS just hides the off-page cards. Prev/next + numbered buttons with smart truncation.",
      "Tabbed episode content (About / Timestamps / Article / Sponsors / Connect / Transcript) with full ARIA tabs pattern + keyboard navigation. Transcript tab is gated behind a 'Become a Member' CTA to drive Supercast subscriptions.",
      "Substack 'Article' tab — RSS-ingested at build time from the Substack publication feed, matched to episodes by ±7-day date window; tab only renders when a match exists.",
      "Description parser strips boilerplate (Supercast links, ad-choices footer, DISCLAIMER blocks) and extracts chapters from the RSS description into a Timestamps tab.",
      "Image weight optimization: endorser photos auto-route to WordPress's `-300x300` thumbnail variants when displayed in 88px circles — reducing photo weight from ~1.5 MB to ~146 KB across the page.",
    ],
    challengesAndSolutions: [
      {
        challenge: "Doc's YouTube uploads are NOT synchronized with the podcast publish schedule — videos can land days after the RSS episode, and titles get A/B-tested in the first 3 days. A naive exact-title matcher missed ~45 of 326 episodes.",
        solution: "Built a 4-tier YouTube matcher: (1) exact title + ±3 days, (2) ≥2 shared significant-token overlap + ±1 day, (3) within ±1 day with exactly one candidate, (4) exact title with no date constraint. Plus a normalization pass that strips RSS-only suffixes like '(YouTube Replay)' and '| Replay'. Match rate climbed from ~86% to ~91%."
      },
      {
        challenge: "Spotify's Web API `/v1/shows/{id}/episodes` endpoint returns the show cover for 316 of 325 episodes — only 9 have unique audio-podcast art there, even though the Spotify app itself shows unique thumbnails for nearly every episode.",
        solution: "Added a final-tier fallback that scrapes Spotify's public embed page (`/embed/episode/{id}`) for each unmatched episode. The embed bakes more image URLs into a `__NEXT_DATA__` JSON blob, including art the Web API doesn't surface. Bounded concurrency (8 parallel) keeps Spotify's CDN from rate-limiting and adds ~10s to the build."
      },
      {
        challenge: "Static sites only rebuild on code push, so new episodes that landed in DynamoDB via the cron Lambda wouldn't appear on the live site until the next manual deploy.",
        solution: "Wired the ingestion Lambda to POST to an Amplify build-webhook URL after every successful upsert. The webhook URL lives in AWS SSM Parameter Store (SecureString) — Lambda reads on cold start, caches across warm invocations. Net result: episodes go live within 24 hours, fully hands-off."
      },
      {
        challenge: "Each Spotify image is served from multiple CDN hosts (`image-cdn-ak.spotifycdn.com` vs `image-cdn-fa.spotifycdn.com`) — same underlying image, different URLs. Comparing full URLs to detect 'show cover repeated' falsely treated CDN-host swaps as unique images.",
        solution: "Switched the comparison to use just the image-hash suffix (`/image/<40-hex-chars>` → last 24 chars are stable identity, first 16 encode size/format). The stable suffix is identical across CDN hosts and size variants, so equality holds where it should."
      },
      {
        challenge: "iTunes Lookup API returns at most 200 episodes regardless of pagination — `offset` parameter is silently ignored. We need per-episode Apple Podcasts deep links for all 326 episodes.",
        solution: "Settled for direct deep links on the 200 most-recent episodes (which is what drives listening anyway) and falls back to the show-level URL for older archive entries. The dedupe-by-trackId logic in the fetcher also keeps the API call count to one (early-exit on the first zero-new-entries response)."
      },
      {
        challenge: "Endorser headshots uploaded at full camera resolution were tanking the page load — one PNG alone was 1.88 MB on an 88px display circle. Page weight was ~3 MB above what it needed to be.",
        solution: "Pointed every endorser `<img>` URL at WordPress's auto-generated `-300x300.jpg` thumbnail variant. WP creates these on upload (no code needed) and they're 4–28 KB each. Net reduction: ~1.4 MB on the endorsements section, plus removed 3 unused cards reclaimed another ~2 MB."
      },
      {
        challenge: "AWS Cost Anomaly Detection flagged a $1.01 spike from heavy Amplify builds during an iteration burst. We needed to keep ongoing costs predictable.",
        solution: "Auto-rebuild trigger is once-per-cron (1×/day), the static site itself is served by CloudFront (free under Amplify Hosting), Lambdas use NodejsFunction with esbuild minification for fast cold starts, and DynamoDB is on-demand pricing. Steady-state monthly cost ≈ $0 within AWS free tier."
      },
    ],
    // Source intentionally omitted — client engagement, not publicly viewable.
    liveDemoUrl: "https://podcast-new.renamalikmd.com",
  },
  {
    id: "8",
    slug: "lachowos-property-management",
    year: "2026",
    pullQuote: "Ten tools collapsed into one schema — billing, signatures, access control, screening, all reconciled in Postgres.",
    title: "LaChowOS - Property Management Platform",
    shortDescription: "A full-scale property management platform for culinary innovation facilities. Built as a monorepo with a NestJS API, Next.js admin/tenant portals, and 10+ third-party integrations.",
    imageUrl: "/images/lachow-thumbnail.png",
    carouselImages: [
      { src: "/images/lachow_bookings.png", alt: "Bookings calendar", caption: "Bookings calendar with database-level exclusion constraints preventing double-booking." },
      { src: "/images/lachow_tenant_dashboard.png", alt: "Tenant portal dashboard", caption: "Tenant self-service portal — leases, bookings, payments, and maintenance in one place." },
      { src: "/images/lachow_leases.png", alt: "Lease management", caption: "Digital lease lifecycle with DocuSign envelope-based signing and auto-activation on completion." },
      { src: "/images/lachow_payments.png", alt: "Payments and rent collection", caption: "Rent collection via Stripe with webhook-based reconciliation and tenant-side payment history." },
      { src: "/images/lachow_reports.png", alt: "Operational reporting", caption: "Operational reporting — revenue, occupancy, and compliance metrics built with Recharts." },
    ],
    tags: ["Next.js", "NestJS", "Prisma", "Stripe", "PostgreSQL", "Turborepo"],
    longDescription: "LaChowOS is a unified property management platform purpose-built for La Chow's mixed-use culinary innovation facilities. It replaces scattered management tools with a single, integrated system covering kitchen scheduling, tenant onboarding, digital lease management with eSignature, rent collection via Stripe, compliance document tracking, maintenance requests, and business intelligence reporting. The platform is built as a Turborepo monorepo with a NestJS backend (45+ modules), a Next.js App Router frontend with dual portals (admin and tenant), and a shared Prisma database layer — all connected to 10+ third-party services including Stripe, DocuSign, SendGrid, AWS S3, ButterflyMX, QuickBooks, and TransUnion SmartMove. LaChowOS deploys to portal.thelachow.com as the authenticated tenant portal for the public marketing site at thelachow.com — I wired the cross-app handoff between the two so signed-in tenants flow from the marketing site directly into the portal.",
    myRole: "Full-Stack Developer",
    myRoles: [
      "Backend Developer — NestJS API architecture, Prisma schema design, 45+ API modules",
      "Frontend Developer — Next.js App Router, admin & tenant portal UI, real-time dashboards",
      "Database Administrator — PostgreSQL schema design, migrations, query optimization",
      "Integration Engineer — Stripe payments, DocuSign eSignatures, SendGrid emails, AWS S3 storage",
      "DevOps — Docker, Render deployment, Turborepo build pipelines, Sentry monitoring",
    ],
    techStack: [
      "TypeScript", "Next.js", "React", "NestJS", "Prisma", "PostgreSQL", "Tailwind CSS",
      "shadcn/ui", "Radix UI", "React Query", "React Hook Form", "Zod", "Zustand",
      "FullCalendar", "Recharts", "Socket.IO", "Stripe", "DocuSign", "SendGrid",
      "AWS S3", "Clerk", "Sentry", "Turborepo", "pnpm", "Docker", "Render", "Supabase",
    ],
    backendFeatures: [
      "45+ NestJS modules covering tenants, leases, bookings, payments, compliance, maintenance, and more.",
      "Stripe integration for rent collection, guest charges, and payment tracking with webhook handlers.",
      "DocuSign eSignature API for digital lease signing workflows.",
      "SendGrid transactional email service for notifications, reminders, and tenant communications.",
      "AWS S3 presigned URL system for secure document and image uploads.",
      "ButterflyMX access control integration for managing property entry permissions.",
      "QuickBooks accounting sync for automated financial record-keeping.",
      "TransUnion SmartMove integration for tenant background screening.",
      "JWT-based authentication with Clerk, role-based access control (Admin, Tenant, Staff).",
      "Socket.IO real-time notifications and live updates across the platform.",
      "Cron-based scheduled jobs for lease expiration alerts, compliance reminders, and data syncs.",
      "PostgreSQL exclusion constraints to prevent double-booking of shared kitchen spaces.",
      "Comprehensive import system with idempotency via externalId for data migration.",
    ],
    frontendFeatures: [
      "Dual-portal architecture: full admin dashboard and tenant self-service portal.",
      "50+ admin pages covering tenant management, lease lifecycle, bookings, payments, compliance, and reports.",
      "Interactive booking calendar using FullCalendar with drag-and-drop scheduling.",
      "Real-time analytics dashboards with Recharts for revenue, occupancy, and compliance metrics.",
      "Complex multi-step forms for lease creation, tenant applications, and property configuration.",
      "Advanced data tables with TanStack React Table for sorting, filtering, and pagination.",
      "Dark/light mode theming with shadcn/ui and Radix UI accessible components.",
      "Responsive design supporting desktop and tablet admin workflows.",
    ],
    challengesAndSolutions: [
      {
        challenge: "Preventing double-booking of shared kitchen spaces across overlapping time slots.",
        solution: "Implemented PostgreSQL exclusion constraints with tsrange and a gist index, enforced at the database level so no application-layer race condition can create overlapping bookings."
      },
      {
        challenge: "Managing 45+ API modules without coupling or circular dependencies.",
        solution: "Used NestJS module-per-feature architecture with clearly defined service boundaries, shared DTOs via class-validator, and Prisma transactions for cross-module writes."
      },
      {
        challenge: "Handling secure document uploads for compliance files, lease agreements, and tenant documents.",
        solution: "Built an AWS S3 presigned URL system that generates time-limited upload/download links, keeping sensitive files off the application server entirely."
      },
      {
        challenge: "Migrating legacy data from DoorLoop while preventing duplicate records.",
        solution: "Designed an import system using externalId-based idempotency — each imported record is checked against its source ID before insertion, allowing safe re-runs of the import process."
      },
      {
        challenge: "Coordinating a monorepo with shared database types across frontend and backend.",
        solution: "Used Turborepo with pnpm workspaces and a shared database package that exports the generated Prisma client, ensuring type-safe database access across all apps."
      },
      {
        challenge: "Implementing digital lease signing with legally binding eSignatures.",
        solution: "Integrated DocuSign's eSignature API with envelope-based workflows, supporting multi-party signing, status callbacks, and automatic lease activation on completion."
      },
    ],
    // Source intentionally omitted — enterprise repo, not publicly viewable.
    // liveDemoUrl points to the public marketing site (thelachow.com); the
    // LaChowOS tenant portal itself lives at portal.thelachow.com behind auth.
    liveDemoUrl: "https://thelachow.com",
  },
  {
    id: "9",
    slug: "hardtruth-preorder",
    year: "2026",
    pullQuote: "A 4-tier bulk pre-order funnel with multi-address shipping CSV upload, a vanilla-JS infinite-loop endorsement carousel, and a custom Stripe Elements checkout that engineered around the metadata-size limit.",
    title: "The Hard Truth — Custom Pre-Order Funnel",
    shortDescription: "A bespoke pre-order conversion funnel for Dr. Rena Malik's first book, The Hard Truth (shippped Nov 3, 2026). Spans the public bonus page, a 4-tier bulk pre-order (BUPP) system, and a custom Stripe Payment Element checkout — all delivered as standalone HTML/CSS/JS snippets dropped onto a WordPress + Elementor site via WPCode.",
    imageUrl: "/images/hardtruth-thumbnail.png",
    carouselImages: [
      { src: "/images/hardtruth_bonuses.png", alt: "Bonus stack with total value", caption: "4-bonus pre-order incentive — Live Masterclass, online course, early chapters PDF, and a sexual-health course discount totaling $608+ value. Each card auto-targets WordPress's 300×300 thumbnail variant for fast loads." },
      { src: "/images/hardtruth_endorsements.png", alt: "Endorsement carousel", caption: "Endorsement carousel built in vanilla JS — 13 confirmed endorsers with infinite-loop cloning, periwinkle-initials-circle placeholder pattern for missing photos, and `<strong>` pull-quote highlighting selected per card." },
      { src: "/images/hardtruth-vip_tiers.png", alt: "BUPP tier selection", caption: "4-tier bulk pre-order: Silver / Gold / Platinum / Diamond — strikethrough retail vs. investment, 'Most Popular' badge on Platinum, tier-specific bonuses (per-tier Q&A invites, personalized videos, keynote outreach)." },
      { src: "/images/hardtruth-vip_checkout.png", alt: "Custom Stripe Elements checkout", caption: "Custom on-site checkout (replacing Stripe Payment Links) built with the Stripe Payment Element — Apple Pay / Google Pay supported, multi-step shipping intent picker (individual / single address / donate some / donate all), and CSV bulk-address upload via FileReader + base64." },
      { src: "/images/hardtruth_podcast_appearances.png", alt: "Podcast Appearances page", caption: "Adjacent deliverable: redesigned 'Podcast Appearances' page (Highlights section + 40-card paginated archive of Doc's guest appearances on other podcasts, including Diary of a CEO, Shawn Ryan, Mel Robbins, and Huberman Lab)." },
    ],
    tags: ["WordPress", "Stripe", "Vanilla JS", "Elementor", "Make.com"],
    longDescription: "A bespoke pre-order sales funnel for Dr. Rena Malik's first book — 'The Hard Truth: Everything Men Need to Know for Good Health, Great Sex, and Long Life' (Nov 3 2026). The engagement spans the public `/hardtruth/` bonus page, the bulk pre-order (`/hardtruth-vip/`) tier system for organizations buying 10+ copies, a custom Stripe Payment Element checkout that replaces Stripe-hosted Payment Links, and a redesigned Podcast Appearances page. Everything is delivered as standalone HTML/CSS/JS snippets layered onto Doc's existing WordPress + Elementor site via the WPCode plugin — no framework, no build step, no platform lock-in. The most technically interesting part is the custom checkout: a multi-step shipping flow (individual / single / donate-some / donate-all intents), CSV bulk-address upload encoded into Stripe metadata, and a hybrid fallback to Make.com Data Store when the metadata size limit would otherwise break Diamond-tier (300-copy) orders.",
    myRole: "Frontend Developer & Payment Integration Engineer",
    myRoles: [
      "Frontend Developer — vanilla HTML/CSS/JS snippets, no framework, dropped into Elementor via WPCode",
      "Payment Integration — Stripe Payment Element with Apple Pay / Google Pay, multi-step shipping form, $397–$9,947 tier pricing",
      "Data Engineer — multi-address shipping serialization, CSV bulk-address upload via FileReader + base64, Make.com Data Store fallback for the 500-char metadata cap",
      "Integration Engineer — Stripe → Make.com webhook payload contract design (with Charles, the automation owner)",
      "Visual Design — match Doc's main-site brand (navy + gold + cream + peri), 4-tier package cards with strikethrough retail pricing and 'Most Popular' badge",
      "Content & QA — endorsement carousel build, copy editing, factual cleanup (degree-suffix verification — DO vs MD — across 13 endorsers against official publisher / podcast sources)",
    ],
    techStack: [
      "WordPress", "Elementor", "WPCode",
      "HTML5", "CSS3", "JavaScript",
      "Stripe.js", "Stripe Payment Intents API", "Stripe Payment Element",
      "Stripe Apple Pay", "Stripe Google Pay",
      "Make.com", "FileReader API", "base64 encoding",
      "CSS Grid", "Flexbox", "CSS custom properties",
    ],
    backendFeatures: [
      "Webhook payload contract design — defined the JSON schema sent to Make.com after `payment_intent.succeeded`, covering tier, customer info, organization name, address count, total copies, Q&A question, video question, page URL, and Stripe order metadata.",
      "Shipping-intent serialization — 4 mutually-exclusive intents (individual addresses per copy, single bulk address, donate-some, donate-all) encoded into the Payment Intent metadata for Charles's Make.com receiver to branch on.",
      "CSV bulk-address upload — FileReader API reads `.csv` client-side → base64 encoded → embedded in Stripe metadata as a single `shipping_csv` field → Make.com decodes via `{{decodeBase64(1.shipping_csv)}}` and parses inline with the built-in CSV module.",
      "Hybrid metadata fallback — when the multi-address bundle would exceed Stripe's 500-char metadata cap (especially Diamond-tier orders, up to 300 copies), the snippet writes a Data Store entry in Make.com keyed by Payment Intent ID. The succeeded-handler looks it up after the payment clears.",
      "Per-tier fulfillment branching — different bonus emails, Q&A invite counts, and personalized-video flags fire from Charles's succeeded-handler based on the tier embedded in metadata.",
      "Beehiiv tag application on every tier so customers automatically enter Doc's newsletter audience.",
    ],
    frontendFeatures: [
      "Vanilla-JS infinite-loop carousel for 13 testimonials — clones `visibleCount` cards at each end of the track, snaps to virtual index on click, teleports invisibly across the boundary. No carousel library.",
      "4-tier package cards (Silver / Gold / Platinum / Diamond) with strikethrough retail pricing, 'Most Popular' badge on Platinum, tier-specific perks, and 'Investment' / 'Claim Your Spot' CTAs.",
      "Multi-step Stripe Payment Element checkout — tier selection → shipping intent picker → address details (individual rows or CSV bulk upload) → recipient name/email/gift memo per address → Stripe payment.",
      "$608+ pre-order bonus stack across 4 cards with image, value, copy, and 'How to Redeem' instructions. Bonus 4 (Heather Hirsch Academy course discount) shipped behind a CSS `display:none` until Doc's bonus-delivery emails were wired with the coupon code, then activated with a one-line toggle.",
      "Endorsement card pattern with both `<img>` and `.ht-testi-ph` (periwinkle initials-circle) placeholder variants — graceful degradation when a headshot hasn't been uploaded yet.",
      "Pull-quote `<strong>` highlighting selected per endorsement card for the gold-color emphasis — sentences chosen for tweet-worthiness from each endorser's body.",
      "Per-card image cropping via inline `object-position` and `transform: scale()` to focus on faces when source photos have off-center composition (e.g., Doctor Mike's headshot needed `object-position: 50% 10%` + `transform: scale(1.5) translateX(-7%)` to bring his face into the 88px circle).",
      "WordPress 300×300 thumbnail-variant routing — every endorser `<img src>` points at WP's auto-generated `-300x300.jpg` for a ~10x file-size reduction (~1.5 MB → ~146 KB across the endorsements section).",
      "Redesigned Podcast Appearances page with a 3-card 'Highlights' section + 40-card paginated archive of Doc's guest appearances (Diary of a CEO, Shawn Ryan Show, Huberman Lab, Mel Robbins Podcast, etc.).",
      "Thanks page personalization — Stripe checkout passes the buyer's first name in a `?first_name=` URL param (renamed from `?name=` to avoid WordPress's reserved query-var collision) so the post-purchase page greets them personally.",
    ],
    challengesAndSolutions: [
      {
        challenge: "Multi-address shipping data couldn't fit in Stripe's 500-char metadata limit — especially for Diamond-tier orders covering up to 300 copies, where the full address bundle (street, city, state, zip, recipient name, email, gift memo per copy) easily exceeded the cap.",
        solution: "Hybrid storage: small orders embed the CSV (base64-encoded) directly in Stripe metadata; larger orders write to a Make.com Data Store entry keyed by Payment Intent ID. The succeeded handler does `if (metadata.shipping_csv) decode-and-parse else lookup Data Store`. Make.com's `{{decodeBase64(...)}}` IML expression handles the inline decode; no extra service needed."
      },
      {
        challenge: "WordPress's built-in `?name=` query parameter is reserved and triggers fuzzy slug matching — passing `?name=Elwison` redirected the thanks page to a 'testosterone' post (it fuzzy-matched 'test' from the param somehow).",
        solution: "Renamed the URL parameter from `?name=` to `?first_name=` in the checkout snippet's redirect logic. Doesn't collide with any WP reserved var, thanks page greets the buyer correctly. Documented this gotcha in the checkout snippet's header comment for future maintainers."
      },
      {
        challenge: "WordPress doesn't ship a carousel component that works for unequal-length testimonial cards — Elementor's built-in carousel jumps layout when adjacent cards have different copy lengths.",
        solution: "Wrote a vanilla-JS infinite-loop carousel using cloned cards + virtual index tracking. The visible track holds `realCount + 2 × visibleCount` cards; navigation increments a virtual index and uses CSS smooth-scroll. When the index crosses into clone territory, we teleport invisibly to the equivalent real position using `scroll-behavior: auto`."
      },
      {
        challenge: "Endorser headshots arrived at full camera resolution — one PNG was 1.88 MB rendering in an 88px display circle, tanking page load. The /hardtruth/ page was getting flagged by AWS Cost Anomaly Detection during heavy iteration weeks.",
        solution: "Routed every endorser `<img src>` URL through WordPress's auto-generated `-300x300.jpg` thumbnail variant. WP creates these on upload at no extra cost, they're 4–28 KB each, and 300×300 at 2x DPR is still crisper than the 88px display needs. Net reduction: ~1.4 MB on just the endorsements section."
      },
      {
        challenge: "Endorser credentials needed to be verifiably accurate — getting 'Doctor Mike, MD' wrong (he's a DO, not MD) on a published book pre-order page risks an awkward correction from one of Doc's peers. The source spreadsheet had been hand-typed and a few entries were ambiguous.",
        solution: "Ran a thorough research pass — verified every endorser's degree, board certifications, book titles (publisher styling), and podcast names against their own websites + publisher pages. Caught 'Doctor Mike, DO' (not MD), 'Gabrielle Lyon, DO' (not MD), 'Vonda Wright is *double* board-certified', 'Mohit Khera's book is *Re-Coupling* (not RE-COUPLING)', 'Testosterone *for* Life (lowercase for)' and ~10 other corrections."
      },
      {
        challenge: "Hardcoded dates (Aug 2026 masterclass, Sep 2026 ship date, Nov 3 2026 launch) needed precise updates as Doc's launch schedule shifted — and Wordpress doesn't offer central date variables across Elementor widgets.",
        solution: "Documented every date occurrence in section-leading HTML comments + grouped related dates together so search/replace across the snippet hits all relevant copy. Made the August→October masterclass swap and September→November launch-date swap into single find-and-replace operations per file (8 instances each, all caught)."
      },
    ],
    // Source intentionally omitted — client engagement, not publicly viewable.
    liveDemoUrl: "https://renamalikmd.com/hardtruth/",
  },
  {
    id: "10",
    slug: "silent-failure-monitor",
    year: "2026",
    pullQuote: "Every check in it exists because that exact thing already broke once, silently, and was only found because somebody happened to look.",
    title: "Silent-Failure Monitor — Health Checks for a Live Book Launch",
    shortDescription: "A stdlib-only Python monitoring system watching 7 subsystems across WordPress, Stripe, AWS and Cloudflare for a client estate — 32 checks in ~15s, SQLite run history, a self-contained HTML dashboard, and a scheduled task that stays silent when clean and only speaks up on failure.",
    tags: ["Python", "SQLite", "Observability", "Testing", "Cloudflare", "AWS"],
    longDescription: "A maintenance tool built for Dr. Rena Malik's web estate in the weeks before her book launch (The Hard Truth, Nov 3 2026). The estate spans a WordPress site behind Cloudflare, two custom Stripe checkouts, an AWS serverless podcast pipeline, a Cloudflare Worker running an affiliate program, and a set of hand-pasted JS snippets. The problem was not that things broke — it was that they broke *silently*: the podcast pipeline stopped publishing for 4 days, a post-payment thank-you page 404'd for 6 days, a bonus form was blocked for a paying customer for 12 days, 42 pages served dead CSS, and a meta description understated the book's bonus offer by $114 for four months. Every one of those was visible from outside and would have been caught in seconds by a check that nobody had written. So the design brief was not 'build a dashboard' but 'encode what has actually failed here'. The whole thing is Python standard library — no pip install, no credentials, no AWS or Cloudflare keys — because every check reads either a public URL or a local file. The most interesting work was not the checks but the tests that prove the checks can fail, and the three separate bugs they caught in the monitor itself.",
    myRole: "Sole engineer — design, implementation, testing, deployment",
    myRoles: [
      "Reliability Engineer — chose what to watch by auditing the engagement's actual incident history rather than monitoring what was easy to monitor",
      "Backend — stdlib-only Python, concurrent reachability sweep, SQLite history schema, no third-party dependencies by design",
      "Frontend — self-contained HTML dashboard with hand-rolled inline-SVG sparklines, light/dark theming, zero network requests so it works offline",
      "Test Engineer — 48 negative tests asserting each check fails on broken input; these caught three real bugs in the monitor that a green production run did not",
      "DevOps — Windows Task Scheduler registration/removal scripts, written as a matched pair so the change is reversible in one command",
    ],
    techStack: [
      "Python 3 (standard library only)", "sqlite3", "urllib", "concurrent.futures",
      "SQLite", "HTML5", "CSS custom properties", "Inline SVG",
      "PowerShell", "Windows Task Scheduler", "Batch",
      "Cloudflare", "AWS API Gateway", "Stripe", "WordPress",
    ],
    backendFeatures: [
      "Seven check groups — page reachability, retired-page redirects, the pre-order page's invariants, Stripe live-mode verification, the AWS podcast pipeline, the Cloudflare Worker's routes, and local snippet integrity.",
      "SQLite run history with a normalised runs/results schema, powering incident spans, flaky-check detection and latency trends.",
      "Incident detection that merges consecutive failures into one span and splits them when a passing run interrupts — so the dashboard answers 'when did this start and is it still going', not just 'is it red now'.",
      "Flaky-check detection — a check that both passed and failed inside the recent window is reported separately, because a flapping dependency reads very differently from a check that has only just started failing.",
      "Stripe live-mode verification that matches the `TEST_MODE` declaration rather than searching for key substrings — both the test and live publishable keys are always present in the page source because a ternary picks between them, so a substring search always matches and proves nothing.",
      "Podcast pipeline checks that cross-reference the Megaphone RSS feed against the API, and read each episode's `wp_post_status` to catch anything errored or stuck mid-transcription past 24 hours.",
      "Cloudflare Worker verification that treats `405 Method Not Allowed` as the healthy signal — the routes are POST-only, so 405 proves the Worker is deployed and the route registered, while 404 means the route is gone.",
      "Exit codes (0 clean / 1 failed / 2 bad arguments) and a `--json` mode, so the same script drives both a human report and a scheduled job without changes.",
    ],
    frontendFeatures: [
      "Self-contained HTML dashboard — no CDN, no fonts, no scripts fetched at runtime, so it renders correctly offline and still works if opened a month later.",
      "Hand-rolled inline-SVG sparklines for response-time trends; no charting library.",
      "Failures and warnings render above the fold so a bad run needs no scrolling, with the full passing report below.",
      "Light/dark theming via CSS custom properties driven by `prefers-color-scheme`, with an explicit `data-theme` override.",
      "Every value HTML-escaped — check detail is scraped from live page content, so a filename containing a tag must render as text rather than execute.",
      "A one-click `.cmd` launcher that runs the checks, records the run, rebuilds the dashboard and opens it; silent on success, holds the window open on failure.",
    ],
    challengesAndSolutions: [
      {
        challenge: "The dead-stylesheet check — the single most important one, written for an incident where 42 pages served purged CSS — passed a stylesheet that did not exist. A green production run looked identical to a correct one, because every live stylesheet genuinely was fine.",
        solution: "A missing Autoptimize file does not 404 here: it answers 302 to `autoptimize_single_fallback.css`, which serves 212KB of `text/html`. So 'status 200 and body not empty' passes a completely dead stylesheet. Fixed by refusing to follow redirects (a 302 is already the symptom) and requiring `Content-Type: text/css`. Only the negative test caught this — it is the reason that test file exists."
      },
      {
        challenge: "The RSS ingestion check failed against a perfectly healthy pipeline, on the client's first real use of the tool.",
        solution: "Ingestion is a batch job on a once-daily 14:00 UTC cron, and episodes publish at 13:00 UTC — so 'in the feed but not yet in the API' is the normal state for up to a day, and the check had no allowance for it. Added a 30-hour grace period derived from the cron interval plus slack. Pinned both halves in tests: a just-published episode must not fail, and one missing for four days must still fail — fixing only the first half would have silently disabled the check."
      },
      {
        challenge: "Response-time trending produced unusable noise — the same page measured 16,634ms in one run and 466ms in the next, while sequential curl to it held steady at ~170ms.",
        solution: "Latency was being read from the concurrent reachability sweep, where eight simultaneous requests each open their own TLS handshake and Cloudflare queues the burst. The slow page changed every run, which is contention at the client, not a slow server. Split the two concerns: reachability stays concurrent, while three key pages are timed sequentially as the faster of two samples (the first request of a run also pays DNS and the handshake — 2,296ms against 511ms and 521ms after it). The invalid samples were cleared from the history and the pass/fail record kept."
      },
      {
        challenge: "A scheduled task pointed at `python` on PATH would have failed quietly — which is exactly the class of failure the tool exists to catch.",
        solution: "On the target machine `python.exe` on PATH is a zero-byte Windows app-execution alias: fine in an interactive shell, unreliable from Task Scheduler. The installer asks Python for its own `sys.executable`, refuses to continue if that resolves to a zero-byte file, and uses the `pythonw.exe` beside the real interpreter so no console window appears. Related discovery: under Task Scheduler both `sys.stdout` and `sys.stderr` are `None`, so `print()` silently does nothing — which is why the log file is mandatory in scheduled mode rather than optional."
      },
      {
        challenge: "Several of the most valuable things to verify cannot be fetched by a script at all, and naive checks on them would have cried wolf on every run.",
        solution: "The newsletter form URL answers 403 to a script and 200 to a browser; six of the ten retailer purchase links go through TinyURL, which starts returning 403/429 after the first request. Rather than disabling those checks or accepting daily false alarms, they assert *presence and shape* on the page — the embed ID, the fallback link, ten retailer anchors each with a destination. A report that cries wolf is a report nobody reads, which would have cost more than the checks were worth."
      },
      {
        challenge: "A scheduled monitor that announces itself every morning gets ignored within a week — and then it is worth nothing on the morning it actually matters.",
        solution: "Silent-when-clean by design: the daily run records the result, appends one line to a log and exits without a window. Only a failure opens the dashboard. The open/no-open decision and the log-line format were extracted into pure functions specifically so both could be unit-tested, since neither is exercised by a clean manual run."
      },
    ],
    // Source intentionally omitted — lives inside a private client engagement repo.
  },
  {
    id: "11",
    slug: "kotoba-japanese-learning",
    year: "2026",
    pullQuote: "A Japanese study app for attention that comes and goes — short timed sessions, one gentle nudge a day, and everything works offline.",
    title: "kotoba - ADHD-Friendly Japanese Learning App",
    shortDescription: "A local-first Android app for learning Japanese: spaced-repetition reviews over JLPT N5-N3 vocabulary and kanji, plus a full offline dictionary with example sentences and animated stroke order.",
    imageUrl: "/images/kotoba-thumbnail.png",
    carouselImages: [
      { src: "/images/kotoba_review.png", alt: "Review cards and stats", caption: "One card at a time: recall it, rate it honestly, and the scheduler decides when it returns." },
      { src: "/images/kotoba_stroke_order.gif", alt: "Animated kanji stroke order", caption: "Every kanji is drawn stroke by stroke from bundled KanjiVG data. Fully offline." },
      { src: "/images/kotoba_dictionary.png", alt: "Offline dictionary", caption: "A word, phrase, sentence and kanji of the day, browsing by kind of word, and every entry in context." },
      { src: "/images/kotoba_kanji.png", alt: "Kanji and sentences", caption: "Kanji by school grade with readings and components, and 60,000+ real sentences." },
      { src: "/images/kotoba_quiz_settings.png", alt: "Quiz modes and settings", caption: "Eight quiz modes with regenerating hints, and settings built around short sessions." },
    ],
    tags: ["Flutter", "Dart", "SQLite", "FSRS", "Python"],
    longDescription: "kotoba is a personal Japanese study app designed around ADHD: short sessions with a hard time limit, no scores to chase, one gentle daily reminder that stays quiet once you have studied, and a calm interface that shows one thing at a time. Reviews are scheduled by FSRS-4.5, the spaced-repetition algorithm behind modern Anki, over a deck of about 17,000 words and 654 kanji at JLPT N5 to N3, introduced most-common first. Alongside the deck sits a complete offline dictionary built from JMdict, with real Tatoeba example sentences, browsing by kind of word, and animated stroke order for thousands of kanji. All progress lives on the phone, so there is no account, no server and nothing to go down.",
    myRole: "Solo Developer",
    myRoles: [
      "Product & UX Design",
      "Flutter Developer",
      "Data Pipeline Engineer",
      "Android Platform Integration",
    ],
    techStack: [
      "Flutter", "Dart", "Material 3",
      "drift", "SQLite", "FTS5",
      "Kotlin (platform channel)", "flutter_local_notifications", "flutter_tts",
      "Python (data builders)", "JMdict", "KANJIDIC2", "KRADFILE", "Tatoeba", "KanjiVG",
      "Gradle", "GitHub Releases",
    ],
    backendFeatures: [
      "FSRS-4.5 scheduler implemented in Dart and checked against the reference algorithm, with per-card stability, difficulty and lapse tracking and an estimate of how much of the deck you would likely remember right now.",
      "Local-first data layer: a read-only study-deck database and a separate progress database, so rebuilding the content never touches anyone's review history.",
      "Offline dictionary on raw SQLite with FTS5 full-text search, ranked in Dart, with romaji input, register-aware alternatives (formal to casual) and a daily pick derived from a date seed.",
      "Python build pipeline that turns JMdict, KANJIDIC2, KRADFILE, Tatoeba and KanjiVG into four bundled databases (about 38 MB compressed), each stamped with a schema version the app checks on startup.",
      "Backup and restore of the whole progress database in a single transaction, with an automatic undo copy kept before any restore.",
      "Daily reminder scheduled with timezone-aware local notifications, skipped on days you have already studied, plus a native Android channel that checks the permissions the phone actually enforces.",
      "369 automated tests, many running against the real shipped data files rather than fixtures.",
    ],
    frontendFeatures: [
      "One-card-at-a-time review flow with four honest ratings and the next interval shown on each button.",
      "Session length and a time limit chosen in settings, so a session ends on its own instead of expanding to fill the evening.",
      "Animated stroke order drawn from KanjiVG vector paths and replayed on tap, respecting the system reduce-motion setting.",
      "Dictionary landing page with a word, phrase, sentence and kanji of the day, and browsing by sixteen kinds of word, kanji by grade and sentences, with kana-row jump chips.",
      "Eight quiz modes (mixed, multiple choice, fill the gap, formal or casual, matching, typing, plus your own misses and added words), with three regenerating hints and an explanation for every answer.",
      "Dark and light themes, and layouts checked at 360dp width and 2x text scale.",
    ],
    challengesAndSolutions: [
      {
        challenge: "The daily reminder never fired on the author's own phone, with no error anywhere in the app.",
        solution: "Traced it with the system alarm dump and logcat: the phone's power manager was dropping the alarm broadcast because the app was not running, logged as a limit on sending broadcasts to a dead process. The app code was fine. Fixed by building a first-launch setup screen that requests the real permissions and walks the user through the phone's Auto-start and background settings, backed by a native channel that reports which of them are actually granted, and a one-tap test reminder to prove it."
      },
      {
        challenge: "JMdict has no JLPT levels, so there is no authoritative N5 to N3 word list to build a deck from.",
        solution: "Derived levels from data that does exist. Kanji are levelled from KANJIDIC2's legacy JLPT tag, whose level 2 is really N3 and N2 together, so N3 is its 370 most frequent kanji by newspaper rank. A word takes the level of its hardest kanji and needs a common-word priority tag to be included. Documented as an approximation in the repo rather than presented as an official list."
      },
      {
        challenge: "Growing the deck from 9,175 to 17,151 words meant rebuilding the content database, which could silently attach every existing review to the wrong word, because review history points at row ids.",
        solution: "The builder now reads the previous database first and keeps every existing row's id, numbering new rows after the highest one. A test locks all 9,459 original ids against the shipped file, and the rebuild was independently diffed to confirm no existing row changed in any column. Verified on the phone afterwards: same streak, same counts, same tricky words."
      },
      {
        challenge: "Browsing the largest word categories (tens of thousands of entries) risked freezing the screen, and filtering out harsh example sentences at runtime made the daily picks take almost half a second.",
        solution: "Big browse lists now build in a background isolate over a separate read-only connection with an in-memory cache, and the sentence filter moved to build time as a stored flag, so the app does no extra work at runtime. Widget tests drive the isolate explicitly so they stay deterministic."
      },
      {
        challenge: "A Flutter SDK upgrade broke the Android build in a chain: Gradle too old, then an NDK mismatch, then a plugin silently skipping its Kotlin sources under the new Android Gradle Plugin.",
        solution: "Migrated the toolchain to Gradle 9.5 and AGP 9.3, pinned the NDK to the Flutter-provided version, and applied the Kotlin plugin and a matching JVM target to the one affected plugin from the root build file. Each step was verified by an actual release build, after one failed build quietly left the previous APK to be installed."
      },
    ],
    // Source repository is private; a signed APK is published on its GitHub Releases page.
  },
  {
    id: "12",
    slug: "pixtag",
    year: "2026",
    pullQuote: "Your folders stay as they are. pixtag adds the tags, the search and the slideshow on top, and keeps all of it on your own disk.",
    title: "pixtag - Photo & Video Viewer with Tags",
    shortDescription: "A Windows desktop app for local photo and video folders: tag and filter files, rename them in batches with undo, and play them from playlists. Built with Tauri 2, Rust and React.",
    imageUrl: "/images/pixtag_grid.jpg",
    carouselImages: [
      { src: "/images/pixtag_grid.jpg", alt: "Folder view with tags", caption: "Folders as they are on disk, with playlists and the tags used in the open folder on the left. All pictures here are generated samples." },
      { src: "/images/pixtag_filter.jpg", alt: "Filtering by tag", caption: "Tick tags to combine them with All or Any. Folder counts show where the matches are." },
      { src: "/images/pixtag_rename.jpg", alt: "Batch rename with preview", caption: "Batch rename shows every new name first, and can be undone." },
      { src: "/images/pixtag_viewer.jpg", alt: "Photo viewer with info panel", caption: "The viewer, with camera details, zoom and keyboard shortcuts for everything." },
      { src: "/images/pixtag_queue.jpg", alt: "Playlist with queue", caption: "Playlists mix photos and videos, with loop, shuffle and a queue." },
    ],
    tags: ["Tauri", "Rust", "React", "TypeScript", "SQLite"],
    longDescription: "pixtag is a desktop viewer for people who keep their photos and videos in ordinary folders. It indexes those folders without moving or copying anything, then adds what File Explorer lacks: tags on files and folders, filters that combine them, batch rename with a live preview and undo, and playlists that mix photos and videos. The video player has speed control, previews on the progress bar and a WebGL view that unwraps 180 and 360 degree VR videos into a normal picture. The backend is Rust with a local SQLite database, the interface is React in the system's own web view, and nothing leaves the computer: no account, no cloud, no tracking.",
    myRole: "Solo Developer",
    myRoles: [
      "Product & UX Design",
      "Rust Backend Developer",
      "Frontend Developer",
    ],
    techStack: [
      "Tauri 2", "Rust", "SQLite", "rusqlite", "rayon", "BLAKE3",
      "React 19", "TypeScript", "Vite", "TanStack Virtual", "WebGL2",
      "Windows Shell API", "NSIS", "GitHub Releases",
    ],
    backendFeatures: [
      "Parallel folder scanner in Rust that hashes files, reads camera data and makes thumbnails, and caches them so that adding a folder again takes seconds.",
      "Files are recognized by content, so tags and playlist places survive when a file is moved or renamed outside the app.",
      "Crash-safe batch rename: the plan is saved before the first file changes, and an interrupted rename is finished or reverted at the next start.",
      "Folder watching through system notifications instead of polling, with changes picked up a few seconds after they happen.",
      "Custom protocol that serves files by library id, so the interface can only ever read files the user added, with byte ranges for seeking in videos.",
      "HEIC photos decoded in the app, so pictures from iPhones open without buying or installing a Windows codec.",
      "The library can be moved to another drive from inside the app: it is copied, checked for damage and missing rows, and only then switched over.",
    ],
    frontendFeatures: [
      "Virtualized grid that only draws the rows on screen, tried with a library of about 11,000 files.",
      "Tag filters with All and Any, and folder counts that update to show where matches are.",
      "Tag editor with suggestions for one file or a whole selection, plus renaming and merging tags across the library.",
      "Viewer with zoom, pan, full screen and complete keyboard control, and preloading so that stepping through photos feels instant.",
      "Video player with speeds from 0.25x to 4x, adjustable seek steps, previews on the progress bar, and resume where you left off.",
      "VR view written in WebGL2 that unwraps side-by-side and top-bottom 180 and 360 degree videos, and guesses the format from the picture.",
    ],
    challengesAndSolutions: [
      {
        challenge: "The video progress bar vanished whenever the mouse left the picture, but every screenshot taken from inside the page looked correct.",
        solution: "The page was fine: Windows was showing the video on its own hardware layer, which painted black over the controls next to it. Capturing the real screen instead of the page proved it. A CSS filter that changes nothing makes the browser draw the video as part of the page, which fixed it."
      },
      {
        challenge: "A batch rename can be interrupted halfway, and names can swap or collide, such as renaming 1.jpg to 2.jpg while 2.jpg becomes 1.jpg.",
        solution: "Files go through temporary names in two passes, using a rename that refuses to replace an existing file. The plan is stored in the database first, so after a crash the next start completes or reverts it. The last rename in a folder can be undone, even after a restart."
      },
      {
        challenge: "HEIC photos failed on the author's own PC. Windows reads them only with a separate HEVC codec, and the web view cannot show them at all.",
        solution: "Compared pure Rust decoders by maintainer and licence, then checked the chosen one against libheif on real HEIC photos: no channel of any pixel differed by more than 1 out of 255. The app now decodes them itself, both for thumbnails and in the viewer."
      },
      {
        challenge: "Moving the library to another drive risks losing the tags, the one thing that cannot be recreated from the photos.",
        solution: "The app takes a consistent copy of the live database, runs an integrity check, compares row counts table by table, and only then changes the setting. The old folder is never deleted, and a failed copy cleans up after itself."
      },
    ],
    githubUrl: "https://github.com/Erudi787/pixtag",
  },
];
