import type {
  AuditLogEntry,
  BlogArticleRecord,
  EmployerRequirementRecord,
  EnquiryRecord,
  InterviewRecord,
  InvoiceRecord,
  JobApplicationRecord,
  PartnerReferralRecord,
  PayrollRecord,
  StaffingAssignmentRecord,
  SupportTicketRecord,
  TrainingRegistrationRecord,
  YcsFaqItem,
  YcsIndustry,
  YcsJob,
  YcsService,
  YcsTrainingProgramme,
} from "./types";

export const YCS_SERVICES: readonly YcsService[] = [
  {
    id: "srv-staffing",
    orderNumber: "01",
    slug: "staffing-solutions",
    title: "Staffing Solutions",
    category: "Core Workforce",
    summary:
      "Temporary, contract, and permanent staffing coordinated under explicit contractual responsibility records.",
    audience: "Growing enterprises, regional plants, and multi-site operations across West Bengal and India.",
    deliverables: [
      "Verified candidate sourcing and structured eligibility screening",
      "Clear employer-of-record and supervision allocation per client contract",
      "Attendance, onboarding, and replacement coordination support",
    ],
    engagementModel: "Staffing Agency & Contract Coordination",
  },
  {
    id: "srv-executive",
    orderNumber: "02",
    slug: "executive-search",
    title: "Executive Search",
    category: "Leadership Advisory",
    summary:
      "Discreet, research-backed leadership recruitment for department heads, plant directors, and senior management.",
    audience: "Boards, founders, and business units appointing critical senior leadership.",
    deliverables: [
      "Role calibration and competency mapping with hiring stakeholders",
      "Confidential market outreach and structured leadership evaluation",
      "Reference coordination and offer closure facilitation",
    ],
    engagementModel: "Retained or Milestone Executive Mandate",
    imageKey: "executive",
  },
  {
    id: "srv-it-tech",
    orderNumber: "03",
    slug: "it-technical-recruitment",
    title: "IT & Technical Recruitment",
    category: "Specialist Talent",
    summary:
      "Targeted sourcing for software engineering, cloud operations, QA, industrial engineering, and specialist technical roles.",
    audience: "Technology teams, digital product centres, and engineering-led manufacturers.",
    deliverables: [
      "Role-specific technical screening aligned with engineering hiring managers",
      "Verified skills and project portfolio review",
      "Structured interview scheduling and candidate feedback tracking",
    ],
    engagementModel: "Specialist Technical Search",
    imageKey: "technical",
  },
  {
    id: "srv-general-workforce",
    orderNumber: "04",
    slug: "general-workforce-solutions",
    title: "General Workforce Solutions",
    category: "Operational Staffing",
    summary:
      "Disciplined mobilization of skilled, semi-skilled, and operational staff for warehousing, logistics, and facilities.",
    audience: "Industrial parks, distribution hubs, and commercial operations.",
    deliverables: [
      "Structured identity and background readiness checks",
      "Shift-ready mobilization aligned to site safety protocols",
      "Ongoing worksite attendance and supervisor feedback loops",
    ],
    engagementModel: "Operational Workforce Deployment",
  },
  {
    id: "srv-hr-outsourcing",
    orderNumber: "05",
    slug: "hr-outsourcing-consulting",
    title: "HR Outsourcing & Consulting",
    category: "People Operations",
    summary:
      "Structured HR policy documentation, onboarding workflows, and employee lifecycle administration within agreed scope.",
    audience: "Mid-sized organizations formalizing HR compliance and employee records.",
    deliverables: [
      "Employee record standardization and onboarding checklists",
      "Leave, attendance, and grievance workflow setup",
      "Role-based access controls for confidential personnel files",
    ],
    engagementModel: "Scoped HR Advisory Retainer",
  },
  {
    id: "srv-payroll",
    orderNumber: "06",
    slug: "payroll-workforce-management",
    title: "Payroll & Workforce Management",
    category: "Compensation & Attendance",
    summary:
      "Accurate INR payroll preparation inputs, attendance reconciliation, and itemized payslip records aligned to client agreements.",
    audience: "Clients seeking auditable monthly attendance-to-payroll preparation.",
    deliverables: [
      "Structured salary component templates in INR",
      "Attendance verification and exception flagging before cycle lock",
      "Audit-ready register exports and billing reconciliation",
    ],
    engagementModel: "Managed Payroll Preparation",
  },
  {
    id: "srv-training",
    orderNumber: "07",
    slug: "training-skill-development",
    title: "Training & Skill Development",
    category: "Workforce Readiness",
    summary:
      "Role-oriented workplace readiness, domain upskilling, and safety orientation led by vetted instructors.",
    audience: "Job seekers preparing for placement and enterprise teams standardizing operational skills.",
    deliverables: [
      "Published programme syllabi with clear eligibility criteria",
      "Practical classroom, live online, and blended cohorts",
      "Structured attendance and completion assessment records",
    ],
    engagementModel: "Cohort & Institutional Training",
    imageKey: "training",
  },
  {
    id: "srv-custom",
    orderNumber: "08",
    slug: "custom-services",
    title: "Custom Workforce Services",
    category: "Tailored Mandates",
    summary:
      "Project-specific recruitment drives, campus hiring coordination, and multi-location ramp-ups tailored to client agreements.",
    audience: "Organizations launching new branches, plants, or seasonal capacity expansions.",
    deliverables: [
      "Dedicated intake review and timeline planning",
      "Clear milestone reporting without unverified volume promises",
      "Single point of coordination across YCS recruitment and HR teams",
    ],
    engagementModel: "Custom Scoped Engagement",
  },
];

export const YCS_INDUSTRIES: readonly YcsIndustry[] = [
  {
    id: "ind-it",
    slug: "information-technology",
    name: "Information Technology & Digital",
    regionFocus: "Kolkata Sector V · Bengaluru · Hybrid",
    description:
      "Software engineering, QA automation, product support, and enterprise IT infrastructure talent.",
    typicalRoles: ["Full-Stack Engineers", "QA Analysts", "Cloud Support", "Business Analysts"],
  },
  {
    id: "ind-mfg",
    slug: "manufacturing-engineering",
    name: "Manufacturing & Industrial Engineering",
    regionFocus: "Howrah · Durgapur · Haldia · Jamshedpur",
    description:
      "Production supervision, quality inspection, maintenance technicians, and plant operations.",
    typicalRoles: ["Production Supervisors", "QA Inspectors", "Maintenance Technicians", "EHS Coordinators"],
  },
  {
    id: "ind-bfsi",
    slug: "bfsi-commercial",
    name: "BFSI & Commercial Finance",
    regionFocus: "Kolkata · Siliguri · Metro Hubs",
    description:
      "Accounts executives, GST & compliance coordinators, relationship officers, and branch operations.",
    typicalRoles: ["Accounts Executives", "Compliance Analysts", "Operations Officers", "Payroll Associates"],
  },
  {
    id: "ind-logistics",
    slug: "logistics-supply-chain",
    name: "Logistics & Supply Chain",
    regionFocus: "Dankuni · Uluberia · Pan-India Corridors",
    description:
      "Warehouse coordination, inventory control, fleet dispatch, and last-mile supervisory teams.",
    typicalRoles: ["Warehouse Leads", "Inventory Controllers", "Dispatch Coordinators", "Fleet Supervisors"],
  },
];

export const YCS_JOBS: readonly YcsJob[] = [
  {
    id: "job-001",
    slug: "senior-full-stack-engineer-kolkata",
    title: "Senior Full-Stack Engineer (TypeScript & Next.js)",
    employerDisplay: "Eastern Digital Systems Pvt. Ltd.",
    industry: "Information Technology & Digital",
    city: "Kolkata (Salt Lake Sector V)",
    state: "West Bengal",
    workMode: "Hybrid",
    employmentType: "Permanent",
    experienceLevel: "Senior",
    experienceRange: "5–8 years",
    salaryMinInr: 1400000,
    salaryMaxInr: 1950000,
    compensationPeriod: "Annual CTC",
    salaryDisclosed: true,
    publishedAt: "2026-12-03",
    closingDate: "2027-01-15",
    status: "Published",
    summary:
      "Lead architecture and delivery of internal enterprise portals and customer-facing web applications using React, Next.js, TypeScript, and PostgreSQL.",
    responsibilities: [
      "Design maintainable App Router features with strict server-side validation",
      "Collaborate with product and QA leads on release quality and automated testing",
      "Mentor mid-level engineers through code reviews and technical documentation",
    ],
    qualifications: [
      "5+ years building production TypeScript and React/Next.js web applications",
      "Strong relational database modeling and REST/API contract design",
      "Clear written and verbal communication in English",
    ],
    requiredDocuments: ["Updated CV (PDF)", "Notice period confirmation"],
    featured: true,
  },
  {
    id: "job-002",
    slug: "accounts-gst-operations-executive-howrah",
    title: "Accounts & GST Operations Executive",
    employerDisplay: "Bengal Precision Components",
    industry: "BFSI & Commercial Finance",
    city: "Howrah",
    state: "West Bengal",
    workMode: "On-site",
    employmentType: "Permanent",
    experienceLevel: "Mid-level",
    experienceRange: "2–4 years",
    salaryMinInr: 32000,
    salaryMaxInr: 44000,
    compensationPeriod: "Monthly salary",
    salaryDisclosed: true,
    publishedAt: "2026-12-05",
    closingDate: "2027-01-20",
    status: "Published",
    summary:
      "Manage day-to-day vendor invoicing, GST reconciliation, and monthly payroll register inputs for a mid-sized manufacturing facility.",
    responsibilities: [
      "Reconcile purchase orders, supplier invoices, and monthly GSTR filings",
      "Prepare attendance-linked payroll verification sheets in INR",
      "Support statutory audit documentation and ledger hygiene",
    ],
    qualifications: [
      "B.Com or equivalent accounting qualification with 2+ years practical experience",
      "Proficiency in TallyPrime, Excel, and GST portal workflows",
      "Working fluency in Bengali, Hindi, and English",
    ],
    requiredDocuments: ["Updated CV", "Educational qualification summary"],
    featured: true,
  },
  {
    id: "job-003",
    slug: "plant-quality-assurance-supervisor-durgapur",
    title: "Plant Quality Assurance Supervisor",
    employerDisplay: "Damodar Industrial Works",
    industry: "Manufacturing & Industrial Engineering",
    city: "Durgapur",
    state: "West Bengal",
    workMode: "On-site",
    employmentType: "Full-time",
    experienceLevel: "Mid-level",
    experienceRange: "3–6 years",
    salaryMinInr: 450000,
    salaryMaxInr: 620000,
    compensationPeriod: "Annual CTC",
    salaryDisclosed: true,
    publishedAt: "2026-12-04",
    closingDate: "2027-01-25",
    status: "Published",
    summary:
      "Oversee incoming raw material inspection, shift-level QA checklists, and ISO compliance documentation on the production floor.",
    responsibilities: [
      "Conduct batch quality audits across two rotational manufacturing shifts",
      "Maintain defect logs and coordinate corrective action with line supervisors",
      "Ensure safety and calibration logs meet internal audit standards",
    ],
    qualifications: [
      "Diploma or B.Tech in Mechanical / Production Engineering",
      "3+ years in industrial quality assurance or shop-floor inspection",
    ],
    requiredDocuments: ["Updated CV", "Previous experience certificates upon shortlist"],
    featured: true,
  },
  {
    id: "job-004",
    slug: "warehouse-dispatch-coordinator-dankuni",
    title: "Warehouse & Dispatch Coordinator",
    employerDisplay: "Verified Regional Logistics Client",
    industry: "Logistics & Supply Chain",
    city: "Dankuni",
    state: "West Bengal",
    workMode: "Field-based",
    employmentType: "Contract",
    experienceLevel: "Junior",
    experienceRange: "1–3 years",
    salaryMinInr: 22000,
    salaryMaxInr: 29000,
    compensationPeriod: "Monthly salary",
    salaryDisclosed: true,
    publishedAt: "2026-12-06",
    closingDate: "2027-01-18",
    status: "Published",
    summary:
      "Coordinate inbound inventory verification, vehicle dispatch scheduling, and daily manifest reporting at a regional distribution hub.",
    responsibilities: [
      "Verify inward GRN entries and daily dispatch manifests",
      "Coordinate shift handovers with loading and transport teams",
      "Escalate transit exceptions and stock discrepancies promptly",
    ],
    qualifications: [
      "Graduate in any discipline with 1+ year logistics or inventory coordination",
      "Comfortable with warehouse management software and spreadsheet reporting",
    ],
    requiredDocuments: ["Updated CV", "Local address verification readiness"],
    featured: true,
  },
  {
    id: "job-005",
    slug: "hr-recruitment-coordinator-kolkata",
    title: "HR & Recruitment Coordinator",
    employerDisplay: "Youthasia Consultancy Services (Internal)",
    industry: "BFSI & Commercial Finance",
    city: "Kolkata",
    state: "West Bengal",
    workMode: "Hybrid",
    employmentType: "Permanent",
    experienceLevel: "Junior",
    experienceRange: "1–3 years",
    salaryMinInr: 26000,
    salaryMaxInr: 35000,
    compensationPeriod: "Monthly salary",
    salaryDisclosed: true,
    publishedAt: "2026-12-07",
    closingDate: "2027-01-30",
    status: "Published",
    summary:
      "Support candidate screening calls, interview coordination, employer requirement intake, and documentation verification for YCS mandates.",
    responsibilities: [
      "Screen inbound candidate profiles against verified job criteria",
      "Schedule client interviews and maintain accurate pipeline stage logs",
      "Coordinate candidate communication in English, Bengali, and Hindi",
    ],
    qualifications: [
      "Bachelor's degree with 1–3 years in recruitment coordination or HR support",
      "Strong attention to documentation privacy and respectful candidate communication",
    ],
    requiredDocuments: ["Updated CV"],
    featured: false,
  },
  {
    id: "job-006",
    slug: "remote-technical-support-specialist",
    title: "Technical Support Specialist (SaaS Operations)",
    employerDisplay: "Confidential Enterprise Client (Authorized)",
    industry: "Information Technology & Digital",
    city: "Kolkata / Remote India",
    state: "West Bengal",
    workMode: "Remote",
    employmentType: "Full-time",
    experienceLevel: "Entry-level",
    experienceRange: "1–2 years",
    salaryMinInr: 360000,
    salaryMaxInr: 480000,
    compensationPeriod: "Annual CTC",
    salaryDisclosed: true,
    publishedAt: "2026-12-02",
    closingDate: "2027-01-12",
    status: "Published",
    summary:
      "Resolve customer configuration tickets, document reproduction steps for engineering, and maintain SLA response discipline.",
    responsibilities: [
      "Triage customer support tickets and verify root causes using diagnostic logs",
      "Maintain clear written updates for business users",
      "Contribute verified solutions to the internal knowledge base",
    ],
    qualifications: [
      "1+ year supporting web applications, SQL basics, or enterprise SaaS",
      "Reliable home broadband connection for remote work",
    ],
    requiredDocuments: ["Updated CV"],
    featured: false,
  },
];

export const YCS_TRAINING_PROGRAMMES: readonly YcsTrainingProgramme[] = [
  {
    id: "trn-01",
    slug: "enterprise-accounts-gst-readiness",
    title: "Enterprise Accounts, GST & Payroll Readiness",
    category: "Finance & Commercial",
    deliveryMode: "Classroom · Kolkata",
    duration: "6 Weeks · Weekend & Weekday Batches",
    eligibility: "Commerce graduates and junior accounts staff",
    summary:
      "Practical training covering GST reconciliations, TDS basics, TallyPrime workflows, and INR payroll register preparation.",
    objectives: [
      "Execute accurate invoice matching and GSTR reconciliation",
      "Prepare structured monthly payroll inputs and statutory summaries",
      "Develop audit-ready spreadsheet reporting habits",
    ],
    scheduleStatus: "Enquiry open for next Kolkata cohort",
  },
  {
    id: "trn-02",
    slug: "modern-web-engineering-cohort",
    title: "Production TypeScript & Web Engineering Readiness",
    category: "IT & Technical",
    deliveryMode: "Blended",
    duration: "8 Weeks · Project-Based",
    eligibility: "Engineering/BCA/MCA graduates with foundational programming",
    summary:
      "Hands-on engineering readiness covering TypeScript, React, REST API validation, Git workflows, and automated testing.",
    objectives: [
      "Build accessible, responsive interfaces with strict TypeScript",
      "Write unit and integration tests before code submission",
      "Practice structured technical interview walkthroughs",
    ],
    scheduleStatus: "Enquiry open · Syllabus review available",
  },
  {
    id: "trn-03",
    slug: "industrial-safety-qa-orientation",
    title: "Industrial Safety & Shop-Floor QA Orientation",
    category: "Manufacturing & Operations",
    deliveryMode: "Classroom · Kolkata",
    duration: "3 Weeks · Practical Lab & Case Modules",
    eligibility: "Diploma / ITI / Technical graduates",
    summary:
      "Foundational shop-floor quality inspection, PPE protocols, shift handover logging, and warehouse safety compliance.",
    objectives: [
      "Follow standardized inspection checklists and defect escalation",
      "Apply workplace safety and emergency readiness procedures",
      "Document shift handover records accurately",
    ],
    scheduleStatus: "Cohort scheduling on employer demand",
  },
  {
    id: "trn-04",
    slug: "business-communication-office-ops",
    title: "Workplace Communication & Client Coordination",
    category: "Professional Skills",
    deliveryMode: "Live Online",
    duration: "4 Weeks · Evening Sessions",
    eligibility: "Freshers and early-career coordinators",
    summary:
      "Structured written business communication, interview readiness, spreadsheet fluency, and client coordination etiquette.",
    objectives: [
      "Draft concise professional emails and status summaries",
      "Manage calendar coordination and structured follow-ups",
      "Present career history clearly during structured interviews",
    ],
    scheduleStatus: "Enquiry open for upcoming batch",
  },
];

export const YCS_FAQS: readonly YcsFaqItem[] = [
  {
    id: "faq-1",
    category: "Candidates",
    question: "Does Youthasia Consultancy Services charge candidates a job placement fee?",
    answer:
      "No unapproved candidate recruitment fees are charged. Applying to approved jobs and onboarding into the Candidate Portal is free; any optional training cohort fee is disclosed upfront in writing prior to batch registration.",
    actionLabel: "Browse approved jobs",
    actionHref: "/jobs",
  },
  {
    id: "faq-2",
    category: "Candidates",
    question: "What details and documents are needed during candidate onboarding?",
    answer:
      "To complete candidate onboarding, provide your contact information, current city or district, experience summary, notice period, and an updated CV summary. Sensitive identity or bank documents are never collected on initial public forms and are requested only after shortlist verification.",
    actionLabel: "Open Candidate Profile",
    actionHref: "/portal?role=candidate",
  },
  {
    id: "faq-3",
    category: "Candidates",
    question: "How do I know the jobs listed on YCS are genuine?",
    answer:
      "Every vacancy on the YCS public job board must pass employer verification and mandate authorization review before publication. Paused, closed, or past-closing-date vacancies stop accepting applications automatically.",
    actionLabel: "View verified vacancies",
    actionHref: "/jobs",
  },
  {
    id: "faq-4",
    category: "Candidates",
    question: "How can I track interview schedules or withdraw an application?",
    answer:
      "Inside the Candidate Portal, every submitted application shows its reference code and current review stage (Submitted, Recruiter Screening, Shortlisted, or Interview Scheduled) alongside scheduled video or in-person interview details. You can also withdraw an active application at any time.",
    actionLabel: "Track my applications",
    actionHref: "/portal?role=candidate",
  },
  {
    id: "faq-5",
    category: "Employers",
    question: "What organization details are required for employer onboarding?",
    answer:
      "Submit your company name, authorized contact person, business email and phone, target role title, headcount, work mode, city, and preferred engagement model (Permanent, Staffing, Executive Search, or Payroll). A YCS coordinator reviews and verifies credentials before activating public listings.",
    actionLabel: "Submit hiring requirement",
    actionHref: "/for-employers",
  },
  {
    id: "faq-6",
    category: "Employers",
    question: "How long does employer verification and vacancy approval take?",
    answer:
      "Submitted mandates enter Pending Review immediately with a unique tracking code. Once YCS verifies organization details and confirms service scope, the mandate moves to Verified and Approved so it can be published directly to the job board or assigned for targeted sourcing.",
    actionLabel: "View Employer Portal",
    actionHref: "/portal?role=employer",
  },
  {
    id: "faq-7",
    category: "Employers",
    question: "Is YCS always the legal employer of record for staffing engagements?",
    answer:
      "No. Contractual responsibility — including legal employer of record, worksite supervision, attendance verification, and statutory PF/ESI compliance — is defined explicitly in each signed client agreement and displayed on every staffing assignment record.",
    actionLabel: "Inspect staffing scope",
    actionHref: "/services#staffing-solutions",
  },
  {
    id: "faq-8",
    category: "Employers",
    question: "How are shortlisting, interviews, and INR GST billing handled?",
    answer:
      "Vetted shortlisted profiles and coordinated interview slots appear directly inside the Employer Portal. All commercial staffing and recruitment invoices are issued in INR with 18% GST itemized and tracked through payment reconciliation.",
    actionLabel: "Open Employer Billing",
    actionHref: "/portal?role=employer",
  },
  {
    id: "faq-9",
    category: "Services",
    question: "Does YCS currently accept applications for overseas or international jobs?",
    answer:
      "No. International recruitment is marked as a future capability and remains inactive until jurisdiction-specific licensing and legal compliance approvals are formally completed.",
  },
  {
    id: "faq-10",
    category: "Services",
    question: "Which regions, compensation formats, and languages does YCS currently support?",
    answer:
      "YCS operates across West Bengal (Kolkata, Howrah, Durgapur, Dankuni, Haldia, Siliguri) and selected Indian metro corridors using INR compensation standards, supporting English, Bengali, and Hindi across public onboarding journeys.",
    actionLabel: "Explore training cohorts",
    actionHref: "/training",
  },
];

export const INITIAL_ENQUIRIES: readonly EnquiryRecord[] = [
  {
    id: "enq-seed-1",
    referenceCode: "YCS-ENQ-2026-104",
    name: "Anirban Chatterjee",
    email: "anirban.c@example.org",
    phone: "+91 98300 00104",
    category: "Employer Hiring Requirement",
    message:
      "Seeking 4 QA inspectors and 1 shift supervisor for our Howrah precision manufacturing unit starting next month.",
    consentAccepted: true,
    status: "In Review",
    createdAt: "2026-12-08T10:15:00Z",
  },
  {
    id: "enq-seed-2",
    referenceCode: "YCS-ENQ-2026-105",
    name: "Sreya Sen",
    email: "sreya.sen@example.org",
    phone: "+91 98300 00105",
    category: "Training Programme",
    message:
      "Interested in the upcoming Kolkata weekend cohort for Enterprise Accounts, GST & Payroll Readiness.",
    consentAccepted: true,
    status: "New",
    createdAt: "2026-12-09T06:40:00Z",
  },
];

export const INITIAL_APPLICATIONS: readonly JobApplicationRecord[] = [
  {
    id: "app-seed-1",
    referenceCode: "YCS-APP-2026-412",
    jobId: "job-001",
    jobSlug: "senior-full-stack-engineer-kolkata",
    jobTitle: "Senior Full-Stack Engineer (TypeScript & Next.js)",
    employerDisplay: "Eastern Digital Systems Pvt. Ltd.",
    candidateName: "Arjun Mukherjee",
    candidateEmail: "arjun.m@example.org",
    candidatePhone: "+91 98300 00412",
    currentLocation: "Kolkata, West Bengal",
    experienceYears: "6 years",
    noticePeriod: "30 days",
    cvSummary:
      "Senior TypeScript & Next.js engineer with production fintech and workforce portal experience in Salt Lake Sector V.",
    consentAccepted: true,
    stage: "Shortlisted",
    submittedAt: "2026-12-07T09:30:00Z",
  },
];

export const INITIAL_EMPLOYER_REQUIREMENTS: readonly EmployerRequirementRecord[] = [
  {
    id: "req-seed-1",
    referenceCode: "YCS-REQ-2026-208",
    organizationName: "Bengal Precision Components",
    contactName: "Debashis Roy",
    contactEmail: "hr@bengalprecision.example.org",
    contactPhone: "+91 98310 00208",
    roleTitle: "Production Line Supervisor",
    serviceModel: "Staffing Solutions",
    workMode: "On-site",
    headcount: 2,
    locationCity: "Howrah, West Bengal",
    budgetSummary: "INR 35,000 – 45,000 / month",
    notes: "Day and evening shift rotation; ISO documentation familiarity preferred.",
    consentAccepted: true,
    status: "Verified",
    submittedAt: "2026-12-06T14:20:00Z",
  },
];

export const INITIAL_INTERVIEWS: readonly InterviewRecord[] = [
  {
    id: "int-seed-1",
    referenceCode: "YCS-INT-2026-301",
    applicationId: "app-seed-1",
    candidateName: "Arjun Mukherjee",
    jobTitle: "Senior Full-Stack Engineer (TypeScript & Next.js)",
    employerDisplay: "Eastern Digital Systems Pvt. Ltd.",
    scheduledAt: "2026-12-12T11:30",
    mode: "Video Call",
    locationOrLink: "Verified client video bridge (link shared on invite)",
    interviewer: "Soumya Sen, Engineering Lead",
    status: "Scheduled",
    outcomeNotes: "Technical architecture and Next.js App Router walkthrough.",
  },
];

export const INITIAL_ASSIGNMENTS: readonly StaffingAssignmentRecord[] = [
  {
    id: "asg-seed-1",
    referenceCode: "YCS-ASG-2026-501",
    workerName: "Subhajit Mondal",
    clientOrganization: "Bengal Precision Components",
    roleTitle: "Quality Inspection Technician",
    worksiteCity: "Howrah, West Bengal",
    employerOfRecordNote:
      "Client-supervised facility; statutory PF/ESI & supervision governed under signed MSA-2026-BPC.",
    startDate: "2026-10-01",
    monthlyGrossInr: 28500,
    status: "Active",
  },
  {
    id: "asg-seed-2",
    referenceCode: "YCS-ASG-2026-502",
    workerName: "Priyanka Halder",
    clientOrganization: "Eastern Digital Systems Pvt. Ltd.",
    roleTitle: "Accounts & Compliance Associate",
    worksiteCity: "Kolkata (Salt Lake Sector V)",
    employerOfRecordNote:
      "Fixed-term staffing engagement; client payroll schedule per agreement EDS-2026-04.",
    startDate: "2026-11-01",
    monthlyGrossInr: 36000,
    status: "Active",
  },
];

export const INITIAL_PAYROLL_RUNS: readonly PayrollRecord[] = [
  {
    id: "pay-seed-1",
    referenceCode: "YCS-PAY-2026-1201",
    assignmentId: "asg-seed-1",
    workerName: "Subhajit Mondal",
    clientOrganization: "Bengal Precision Components",
    periodLabel: "December 2026",
    payableDays: 26,
    presentDays: 25,
    grossInr: 27404,
    deductionsInr: 2150,
    netPayableInr: 25254,
    status: "Verified",
  },
  {
    id: "pay-seed-2",
    referenceCode: "YCS-PAY-2026-1202",
    assignmentId: "asg-seed-2",
    workerName: "Priyanka Halder",
    clientOrganization: "Eastern Digital Systems Pvt. Ltd.",
    periodLabel: "December 2026",
    payableDays: 26,
    presentDays: 26,
    grossInr: 36000,
    deductionsInr: 2600,
    netPayableInr: 33400,
    status: "Draft",
  },
];

export const INITIAL_INVOICES: readonly InvoiceRecord[] = [
  {
    id: "inv-seed-1",
    invoiceNumber: "YCS/2026-27/014",
    clientOrganization: "Eastern Digital Systems Pvt. Ltd.",
    serviceDescription: "Specialist Technical Recruitment Mandate & Onboarding Support",
    subtotalInr: 85000,
    gstInr: 15300,
    totalInr: 100300,
    dueDate: "2026-12-28",
    paymentReference: "NEFT-HDFC-8841209",
    status: "Paid",
    issuedAt: "2026-12-01",
  },
  {
    id: "inv-seed-2",
    invoiceNumber: "YCS/2026-27/019",
    clientOrganization: "Bengal Precision Components",
    serviceDescription: "Managed Staffing & Payroll Preparation (December 2026 Cycle)",
    subtotalInr: 42000,
    gstInr: 7560,
    totalInr: 49560,
    dueDate: "2027-01-05",
    paymentReference: "",
    status: "Issued",
    issuedAt: "2026-12-08",
  },
];

export const INITIAL_SUPPORT_TICKETS: readonly SupportTicketRecord[] = [
  {
    id: "sup-seed-1",
    ticketCode: "YCS-SUP-2026-701",
    requesterName: "Arjun Mukherjee",
    requesterEmail: "arjun.m@example.org",
    requesterRole: "Candidate",
    category: "Application Support",
    subject: "Clarification on technical round interview window",
    message:
      "Please confirm whether portfolio architecture slides may be shared during the video round.",
    staffReply:
      "Confirmed with Eastern Digital Systems panel: concise architecture diagrams are welcome.",
    status: "Resolved",
    createdAt: "2026-12-08T12:15:00Z",
  },
  {
    id: "sup-seed-2",
    ticketCode: "YCS-SUP-2026-702",
    requesterName: "Debashis Roy",
    requesterEmail: "hr@bengalprecision.example.org",
    requesterRole: "Employer",
    category: "Employer Billing",
    subject: "Request GST tax invoice copy for December cycle",
    message: "Kindly share the updated HSNSAC code summary for invoice YCS/2026-27/019.",
    staffReply: "",
    status: "Open",
    createdAt: "2026-12-09T07:10:00Z",
  },
];

export const INITIAL_TRAINING_REGISTRATIONS: readonly TrainingRegistrationRecord[] = [
  {
    id: "treg-seed-1",
    referenceCode: "YCS-TRN-2026-601",
    programmeId: "trn-01",
    programmeTitle: "Enterprise Accounts, GST & Payroll Readiness",
    learnerName: "Sreya Sen",
    learnerEmail: "sreya.sen@example.org",
    learnerPhone: "+91 98300 00105",
    city: "Kolkata, West Bengal",
    status: "Seat Confirmed",
    submittedAt: "2026-12-08T15:00:00Z",
  },
];

export const INITIAL_PARTNERS: readonly PartnerReferralRecord[] = [
  {
    id: "prt-seed-1",
    referenceCode: "YCS-PRT-2026-801",
    partnerName: "Durgapur Technical Placement Cell",
    contactEmail: "placement.cell@example.org",
    region: "Paschim Bardhaman, West Bengal",
    referredEntity: "Damodar Industrial Works — Shop-floor QA batch",
    commissionModel: "Fixed Milestone Fee (Post 90-day Retention)",
    status: "Approved",
    createdAt: "2026-12-04T11:00:00Z",
  },
];

export const INITIAL_AUDIT_LOGS: readonly AuditLogEntry[] = [
  {
    id: "aud-seed-1",
    timestamp: "2026-12-08T10:25:00Z",
    actorRole: "Admin Governance",
    action: "INVOICE_ISSUED",
    targetRef: "YCS/2026-27/019",
    summary: "Issued GST invoice INR 49,560 to Bengal Precision Components.",
  },
  {
    id: "aud-seed-2",
    timestamp: "2026-12-07T16:10:00Z",
    actorRole: "Staff Coordinator",
    action: "INTERVIEW_SCHEDULED",
    targetRef: "YCS-INT-2026-301",
    summary: "Scheduled Video Call interview for Arjun Mukherjee (YCS-APP-2026-412).",
  },
  {
    id: "aud-seed-3",
    timestamp: "2026-12-06T14:35:00Z",
    actorRole: "Staff Coordinator",
    action: "REQUIREMENT_VERIFIED",
    targetRef: "YCS-REQ-2026-208",
    summary: "Verified Bengal Precision Components corporate hiring mandate.",
  },
];

export const INITIAL_BLOG_ARTICLES: readonly BlogArticleRecord[] = [
  {
    id: "blog-seed-1",
    slug: "verifying-hiring-mandates-before-shortlisting",
    title: "Verifying Hiring Mandates Before Candidate Shortlisting in West Bengal",
    category: "Hiring Governance",
    summary:
      "How YCS separates employer intake from public job publication to protect applicants and establish clear contractual hiring terms upfront.",
    authorName: "YCS Recruitment Advisory Desk",
    authorRole: "Operations & Mandate Governance",
    publishedAt: "2026-12-04",
    readTimeLabel: "4 min read",
    status: "published",
    featured: true,
    blocks: [
      {
        type: "paragraph",
        text: "Unverified job postings waste candidate effort and erode employer credibility. At Youthasia Consultancy Services, every organization onboarding through the Employer Intake desk enters Pending Review before any role becomes visible on the public job board.",
      },
      {
        type: "heading",
        text: "Three Checks Completed Prior to Publication",
      },
      {
        type: "list",
        items: [
          "Authorized contact verification with business email and representative sign-off.",
          "Explicit distinction between permanent direct hiring and contract staffing supervision.",
          "Clarity on worksite city, work mode, and compensation format in INR.",
        ],
      },
      {
        type: "paragraph",
        text: "Once verified and approved, vacancies publish with explicit closing dates so candidates never apply to closed or stale mandates.",
      },
    ],
    createdAt: "2026-12-04T09:00:00Z",
    updatedAt: "2026-12-04T11:30:00Z",
  },
  {
    id: "blog-seed-2",
    slug: "candidate-onboarding-readiness-checklist",
    title: "Candidate Onboarding Readiness: Documents, Notice Periods, and Transparent Screening",
    category: "Candidate Readiness",
    summary:
      "What applicants across Kolkata, Howrah, and Durgapur need during initial YCS registration—and what sensitive documents stay protected until shortlist.",
    authorName: "YCS Candidate Support Desk",
    authorRole: "Candidate Screening & Placement",
    publishedAt: "2026-12-06",
    readTimeLabel: "3 min read",
    status: "published",
    featured: true,
    blocks: [
      {
        type: "paragraph",
        text: "Public application forms should collect only what is needed to evaluate fit safely. YCS never asks applicants to upload sensitive financial or government ID proofs during initial public browsing.",
      },
      {
        type: "heading",
        text: "Recommended Initial Profile Preparation",
      },
      {
        type: "list",
        items: [
          "Concise CV summary highlighting verified roles, technical skills, and tools used.",
          "Accurate current district/city and preferred work mode (on-site, hybrid, remote, or field-based).",
          "Realistic notice period confirmation aligned with your current employment terms.",
        ],
      },
      {
        type: "paragraph",
        text: "Every application generates a unique tracking code visible inside your Candidate Portal, alongside interview mode details and one-click withdrawal if priorities change.",
      },
    ],
    createdAt: "2026-12-06T10:15:00Z",
    updatedAt: "2026-12-06T12:00:00Z",
  },
  {
    id: "blog-seed-3",
    slug: "contract-staffing-vs-direct-placement-scope",
    title: "Contract Staffing vs. Direct Placement: Documenting Employer-of-Record Scope",
    category: "Workforce & Payroll",
    summary:
      "Why commercial organizations benefit from explicit supervision, attendance verification, and INR payroll schedules before worker mobilization.",
    authorName: "YCS Workforce & Compliance Team",
    authorRole: "Staffing & Payroll Administration",
    publishedAt: "2026-12-07",
    readTimeLabel: "5 min read",
    status: "published",
    featured: false,
    blocks: [
      {
        type: "paragraph",
        text: "Regional industrial plants, logistics hubs, and service offices frequently combine permanent core staff with contract operations teams. Confusion over worksite supervision or statutory payroll responsibility creates avoidable operational friction.",
      },
      {
        type: "heading",
        text: "Accountability Fields Recorded on Every Assignment",
      },
      {
        type: "list",
        items: [
          "Explicit employer-of-record note tied to the signed master service agreement.",
          "Worksite city, reporting schedule, and monthly gross compensation in INR.",
          "Payable days vs. present days attendance ledger prior to GST invoice generation.",
        ],
      },
      {
        type: "paragraph",
        text: "Maintaining structured boundaries from day one ensures workers receive timely, transparent pay calculations and corporate clients stay audit-ready.",
      },
    ],
    createdAt: "2026-12-07T08:45:00Z",
    updatedAt: "2026-12-07T14:10:00Z",
  },
  {
    id: "blog-seed-4",
    slug: "gst-payroll-cohort-curriculum-draft-review",
    title: "Preparing Junior Accounts Teams for Monthly GST & Payroll Cycles",
    category: "Training & Skills",
    summary:
      "Editorial draft reviewing upcoming Kolkata classroom workshops covering invoice matching, TDS registers, and attendance-to-payroll reconciliations.",
    authorName: "YCS Training Faculty",
    authorRole: "Workforce Readiness",
    publishedAt: "2026-12-09",
    readTimeLabel: "3 min read",
    status: "in_review",
    featured: false,
    blocks: [
      {
        type: "paragraph",
        text: "Draft briefing for internal editorial sign-off prior to publishing cohort dates for commerce graduates.",
      },
    ],
    createdAt: "2026-12-09T09:00:00Z",
    updatedAt: "2026-12-09T09:00:00Z",
  },
];


