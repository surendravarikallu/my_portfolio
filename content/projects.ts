export interface CaseStudy {
  slug: "skillnox-ai" | "skillnox" | "kitaghire";
  title: string;
  headline: string;
  summary: string;
  cover: { src: string; alt: string };
  /** The app on a phone, shown on small screens. Public pages only. */
  phone: { src: string; alt: string };
  /** The one result shown on the home page. */
  highlight: { value: string; label: string };
  url: string;
  since: string;
  stack: string[];
  stats: { value: string; label: string }[];
  /** The story told by the artwork at the top of the case study. The drawings expect four steps. */
  journey: { title: string; body: string }[];
  problem: string;
  built: string[];
  path: { name: string; detail: string }[];
  decisions: { title: string; body: string }[];
  results?: {
    title: string;
    columns: string[];
    rows: { metric: string; values: string[] }[];
    note: string;
  };
}

export const role =
  "I designed and built this on my own, with guidance from the college’s Training and Placement Officer and its system administrators.";

export const caseStudies: CaseStudy[] = [
  {
    slug: "skillnox-ai",
    title: "Skillnox.AI",
    headline: "Mock interviews that listen, follow up and score.",
    summary:
      "A placement-preparation platform where students sit spoken AI interviews, get a scored report, and tailor their resume to real job openings.",
    cover: { src: "/covers/skillnox-ai.webp", alt: "Skillnox.AI landing page: the AI interview platform that prepares and verifies every student" },
    phone: { src: "/covers/skillnox-ai-phone.webp", alt: "Skillnox.AI on a phone" },
    highlight: { value: "364", label: "AI interviews held with students" },
    url: "https://skillnoxai.kitaghire.in",
    since: "Since November 2025",
    stack: ["React", "Node.js", "FastAPI", "PostgreSQL", "Redis", "Groq", "NVIDIA NIM"],
    stats: [
      { value: "350+", label: "active final-year students" },
      { value: "364", label: "interviews held" },
      { value: "0.67 s", label: "median time for the AI to score" },
    ],
    journey: [
      { title: "It asks out loud", body: "A spoken interview for a technical, HR, coding or system design round." },
      { title: "It listens", body: "The student answers by voice, with a live transcript on screen." },
      { title: "It follows up", body: "The next question builds on that answer, as a real interviewer’s would." },
      { title: "It scores", body: "The student gets a scorecard with a rubric that explains the result." },
    ],
    problem:
      "A placement office cannot sit down with every student for a realistic mock interview. Practice question lists do not help much either, because real interviewers react to what you say. The goal was an interviewer that holds a spoken conversation, asks sensible follow-ups, and explains the score afterwards.",
    built: [
      "Live spoken interviews for technical, HR, coding and system design rounds, with follow-up questions based on each answer",
      "Scorecards with a rubric, sent to the student after the interview",
      "Resume checks against a job description, and one-page tailored resumes",
      "Job discovery across 67 Indian company boards, built on the open-source career-ops project",
      "Scheduling and readiness tracking for placement staff",
    ],
    path: [
      { name: "Browser", detail: "Voice, code editor and live transcript" },
      { name: "Node.js cluster", detail: "Four workers, WebSockets and a scoring queue" },
      { name: "Two AI services", detail: "FastAPI, with automatic failover between them" },
      { name: "Model providers", detail: "Groq first, NVIDIA NIM when Groq is busy" },
    ],
    decisions: [
      {
        title: "Dropping the local model",
        body: "The first version ran Qwen 2.5, a 7-billion-parameter model, on the college server. With no usable GPU, a short reply took about 40 seconds. I moved to cloud models with two providers behind one router. The median scoring call now takes 0.67 seconds, measured over 30 runs.",
      },
      {
        title: "Scoring in the background",
        body: "Students should not wait on a model to move to the next question. Answers are acknowledged at once and scored by a priority queue that retries with increasing delays when a provider fails.",
      },
      {
        title: "Finding what blocked everything",
        body: "The first load test failed 95% of the time. The main cause was password hashing running on the same thread that served requests. Moving it to worker threads, replacing a slow queue sort with a heap, and merging three database calls into one fixed it.",
      },
    ],
    results: {
      title: "Load test at 1,000 virtual users",
      columns: ["Before", "After"],
      rows: [
        { metric: "Failed interviews", values: ["95.39%", "0%"] },
        { metric: "Login, slowest 1%", values: ["48.2 s", "38 ms"] },
        { metric: "Saving an answer, slowest 1%", values: ["34.6 s", "18 ms"] },
        { metric: "Final scorecard, slowest 1%", values: ["210.5 s", "530 ms"] },
      ],
      note: "k6, December 2026, on one six-core workstation. Before ran on one worker, after on four. AI replies were simulated at 180 to 420 ms, so this measures my system and not the model providers. Usage figures are from December 2026.",
    },
  },
  {
    slug: "skillnox",
    title: "Skillnox",
    headline: "Campus exams for a college that logs in all at once.",
    summary:
      "An online exam and coding-contest platform with live leaderboards, sandboxed code execution and proctoring.",
    cover: { src: "/covers/skillnox.webp", alt: "Skillnox landing page: evaluate your skills with Skillnox" },
    phone: { src: "/covers/skillnox-phone.webp", alt: "Skillnox on a phone" },
    highlight: { value: "0", label: "failed of 146,045 web/cache/DB requests (k6)" },
    url: "https://skillnox.kitaghire.in",
    since: "Since September 2025",
    stack: ["React", "Node.js", "Socket.IO", "PostgreSQL", "Redis", "Docker"],
    stats: [
      { value: "1,000+", label: "registered students in 5 departments" },
      { value: "5,000", label: "virtual users in the load test" },
      { value: "0", label: "failed requests of 146,045" },
    ],
    journey: [
      { title: "Everyone arrives at once", body: "A campus exam starts at a fixed minute, and the whole room logs in together." },
      { title: "The ranking moves live", body: "Scores come in and the leaderboard reorders itself while the contest runs." },
      { title: "Every screen agrees", body: "When a score changes, every server process drops its old copy, so nobody sees a stale ranking." },
      { title: "Nothing gets dropped", body: "In a load test with 5,000 virtual users, all 146,045 requests succeeded." },
    ],
    problem:
      "Campus exams start at a fixed minute. Everyone logs in, loads questions and submits together, and a slow page can cost a student marks. The platform also has to discourage cheating and run code written by strangers, all on a single college server.",
    built: [
      "Coding and multiple-choice contests with a full code editor and timed sections",
      "Leaderboards that update live during a contest",
      "Student code runs inside locked-down Docker containers",
      "Proctoring that watches for tab switches, blocked shortcuts and phones on camera",
      "Six kinds of PDF report for staff, from rankings to time analysis",
    ],
    path: [
      { name: "Browser", detail: "Editor, timer and proctoring" },
      { name: "Node.js cluster", detail: "Eight workers in the test, each with its own memory cache" },
      { name: "Redis", detail: "Shared sessions and cache, plus clear-your-cache messages" },
      { name: "PostgreSQL", detail: "The final source of truth" },
    ],
    decisions: [
      {
        title: "Three places to find an answer",
        body: "A leaderboard request checks the worker’s memory, then Redis, and only then the database. When a score changes, Redis tells every worker to drop its old copy, so nobody sees a stale ranking.",
      },
      {
        title: "One question, asked once",
        body: "If 50 students open the same leaderboard in the same instant, one database query runs and all 50 share the result.",
      },
      {
        title: "The setting that slowed everything",
        body: "A memory monitor was set to clear caches above 60 MB. Under load it fired constantly, so the caches never helped. Raising the limit to 1,200 MB to match the real worker size ended the loop.",
      },
    ],
    results: {
      title: "Three load tests at 5,000 virtual users",
      columns: ["23 May", "25 June", "26 June"],
      rows: [
        { metric: "Requests", values: ["97,449", "92,620", "146,045"] },
        { metric: "Successful", values: ["99.66%", "95.28%", "100%"] },
        { metric: "Average response", values: ["n/a", "1.6 s", "3.97 ms"] },
        { metric: "Slowest 1%", values: ["30.73 s", "60 s", "17.12 ms"] },
      ],
      note: "k6, 2026, on one 12-core server with 32 GB of memory. The last run lasted 20 minutes, the others 14. In the last run code execution was simulated, password hashing was lightened and questions were not shuffled per student, so it measures the web, cache and database layers rather than a full exam.",
    },
  },
  {
    slug: "kitaghire",
    title: "KITAghire",
    headline: "Placements and alumni, managed in one portal.",
    summary:
      "A placement management and alumni portal for KITS Akshar, from recruitment drives and training to the graduates who came before.",
    cover: { src: "/covers/kitaghire.webp", alt: "KITAghire sign-in page with a list of current recruitment drives" },
    phone: { src: "/covers/kitaghire-phone.webp", alt: "KITAghire on a phone" },
    highlight: { value: "350+", label: "final-year students it serves" },
    url: "https://kitaghire.in",
    since: "Since September 2025",
    stack: ["React", "Node.js", "Express", "PostgreSQL", "Drizzle ORM"],
    stats: [
      { value: "350+", label: "final-year students it serves" },
      { value: "23", label: "database tables behind it" },
      { value: "3", label: "report formats: Excel, PDF and Word" },
    ],
    journey: [
      { title: "Follow one student", body: "Grades and backlogs come in from the exam cell, so each record is ready before a drive opens." },
      { title: "The office opens a drive", body: "Placement staff set the eligibility rules, and the portal works out who qualifies." },
      { title: "The student meets a company", body: "Students who qualify are notified and register for the drive online." },
      { title: "A graduate stays in touch", body: "They join the alumni network, and can register and send updates themselves." },
    ],
    problem:
      "Placement records were handled by hand: who is eligible for a drive, who registered, who attended training, where alumni ended up. Each report meant collecting it all again. The office needed one place to run the whole year.",
    built: [
      "Recruitment drives with eligibility rules, registration and notifications",
      "An alumni network that graduates can register for themselves",
      "Student and alumni records with bulk import and export",
      "Training attendance, tests and results",
      "Excel, PDF and Word reports generated from live data",
      "A preparation library with past CRT, aptitude and reasoning materials",
      "A section for the college’s National Service Scheme unit, including a blood donor register",
    ],
    path: [
      { name: "Browser", detail: "Separate views for students and placement staff" },
      { name: "Express API", detail: "Role checks, audit log and scheduled jobs" },
      { name: "PostgreSQL", detail: "Students, drives, training and reports" },
      { name: "Exam cell sync", detail: "Brings in grades and backlogs" },
    ],
    decisions: [
      {
        title: "One account for every app",
        body: "Students use the same login for KITAghire and Skillnox.AI. The apps were built at different times with different password formats, so sign-in recognises each one and existing accounts keep working.",
      },
      {
        title: "The academic year moves itself",
        body: "On 1 May a scheduled job promotes every student by a year, with a guard so it can only run once. Database backups run every day without anyone remembering to do it.",
      },
      {
        title: "Built for personal data",
        body: "The portal holds real student records, so access depends on role, changes are written to an audit log, uploads are checked, and repeated login attempts are limited.",
      },
    ],
  },
];

export const otherProjects = [
  {
    title: "Global Smile",
    description: "Smile previews, treatment costs and follow-ups for dental clinics. Won first prize at Elevate X.",
    stack: "React, Vite, Tailwind CSS",
    demo: "https://global-smile-lc5h.onrender.com/",
    code: "https://github.com/surendravarikallu/Global-Smile",
  },
  {
    title: "Student Connect",
    description: "A marketplace where verified college students find short local jobs. Third prize at the CSE hackathon.",
    stack: "Python, Django, PostgreSQL",
    demo: "https://studentconnect-sjc1.onrender.com/",
    code: "https://github.com/surendravarikallu/HSJM",
  },
  {
    title: "Bug Bounty",
    description: "A security contest with log analysis, vulnerable web apps and team scoring.",
    stack: "React, Node.js, Express",
    demo: "https://bug-bounty-j687.onrender.com/",
    code: "https://github.com/surendravarikallu/Bug_Bounty",
  },
  {
    title: "Algo Assistant",
    description: "A chat assistant that drafts Algorand tokens, NFTs and smart contracts.",
    stack: "React, Node.js, Gemini API",
    demo: "",
    code: "https://github.com/surendravarikallu/Algo-assistant",
  },
  {
    title: "LumoraEd",
    description: "Learning roadmaps, coding challenges and progress tracking for students.",
    stack: "React, Node.js, MongoDB",
    demo: "https://lumoraed.onrender.com/",
    code: "https://github.com/surendravarikallu/LumoraEd",
  },
  {
    title: "SkySense",
    description: "A weather dashboard with live forecasts and an interactive map.",
    stack: "TypeScript, Leaflet",
    demo: "https://weather-dashboard-wmdm.vercel.app/",
    code: "https://github.com/surendravarikallu/weather_dashboard",
  },
];
