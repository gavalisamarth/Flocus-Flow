import Dexie, { type Table } from 'dexie';
import type {
  Goal,
  LinkedFolder,
  Milestone,
  PreflightLog,
  Project,
  RetentionItem,
  SkillNode,
  SyllabusMaterial,
  Task,
  UserProfile,
  XpHistoryEntry,
} from '../types/models';
import { addDays, toLocalDateKey } from './dateUtils';
import { calculateQuestXp, getRankForLevel } from './rpgEngine';

export class FocusFlowDB extends Dexie {
  userProfile!: Table<UserProfile, string>;
  linkedFolders!: Table<LinkedFolder, string>;
  goals!: Table<Goal, string>;
  skillNodes!: Table<SkillNode, string>;
  syllabusMaterials!: Table<SyllabusMaterial, string>;
  projects!: Table<Project, string>;
  milestones!: Table<Milestone, string>;
  tasks!: Table<Task, string>;
  retentionLedger!: Table<RetentionItem, string>;
  preflightLogs!: Table<PreflightLog, string>;
  xpHistory!: Table<XpHistoryEntry, string>;

  constructor() {
    super('FocusFlowSystemDB');
    this.version(1).stores({
      userProfile: 'id',
      linkedFolders: 'id, domainId, syncEnabled',
      goals: 'id, type, domain',
      skillNodes: 'id, domain, tier, status',
      syllabusMaterials: 'id, domain, subject, driveFileId',
      projects: 'id, domain, status',
      milestones: 'id, projectId',
      tasks: 'id, priority, domain, completed, dueDate, skillNodeId, projectMilestoneId, retentionId',
      retentionLedger: 'id, domain, nextReviewDate, taskId',
      preflightLogs: 'id, date',
      xpHistory: 'id, date, domain, taskId',
    });
  }
}

export const db = new FocusFlowDB();

function buildSeedData() {
  const today = toLocalDateKey();
  const nowIso = new Date().toISOString();

  const userProfile: UserProfile = {
    id: 'hunter-primary',
    email: 'gavalisamarth2007@gmail.com',
    displayName: 'Samarth // Hunter-01',
    level: 12,
    currentXp: 410,
    rank: getRankForLevel(12) === 'D-Rank' ? 'C-Rank' : getRankForLevel(12), // Seed spec: LV.12 C-Rank visual
    stats: {
      INT: 28,
      SEC: 19,
      ARC: 24,
      FOR: 21,
      VIT: 16,
    },
    streakDays: 9,
    lastActiveDate: today,
    onboardingCompleted: false,
    branch: 'B.Tech Instrumentation Engineering',
    capacityMode: 'NORMAL',
    dailyCapacityMin: 210,
    collegeHours: { start: '09:00', end: '17:00' },
    quietHours: { start: '22:00', end: '07:00' },
    notificationPrefs: {
      enabled: false,
      tone: 'SYSTEM',
      intervalMin: 60,
      eveningCheckTime: '21:00',
      snoozedUntil: null,
    },
    uiPrefs: {
      crtEnabled: true,
      sfxEnabled: true,
    },
    lastCalibrationDate: addDays(today, -6),
  };

  // Respect exact Rank formula for future recalculations; display spec seed at C-Rank
  const linkedFolders: LinkedFolder[] = [
    {
      id: 'fld_gate',
      domainId: 'GATE',
      driveFolderId: '1A_GATE_IN_2027_NOTES',
      folderName: 'GATE_IN',
      lastPageToken: 'delta_102',
      lastSyncedAt: addDays(today, -1) + 'T19:40:00.000Z',
      syncEnabled: true,
      status: 'SYNCED',
      fileCount: 18,
    },
    {
      id: 'fld_sem',
      domainId: 'SEM',
      driveFolderId: '1B_SEM4_INST_NOTES',
      folderName: 'Semester_Notes',
      lastPageToken: 'delta_204',
      lastSyncedAt: addDays(today, 0) + 'T07:10:00.000Z',
      syncEnabled: true,
      status: 'SYNCED',
      fileCount: 14,
    },
    {
      id: 'fld_cyber',
      domainId: 'CYBER',
      driveFolderId: '1C_CYBER_CTF_LABS',
      folderName: 'Cybersecurity',
      lastPageToken: 'delta_308',
      lastSyncedAt: addDays(today, -2) + 'T21:15:00.000Z',
      syncEnabled: true,
      status: 'PENDING',
      fileCount: 11,
    },
    {
      id: 'fld_ai',
      domainId: 'AI',
      driveFolderId: '1D_AI_ML_PAPERS',
      folderName: 'AI_ML',
      lastPageToken: 'delta_406',
      lastSyncedAt: addDays(today, -1) + 'T16:05:00.000Z',
      syncEnabled: true,
      status: 'SYNCED',
      fileCount: 16,
    },
    {
      id: 'fld_proj',
      domainId: 'AI',
      driveFolderId: '1E_PROJECT_DOCS',
      folderName: 'Project_Docs',
      lastPageToken: 'delta_510',
      lastSyncedAt: addDays(today, -3) + 'T14:22:00.000Z',
      syncEnabled: false,
      status: 'SYNCED',
      fileCount: 9,
    },
  ];

  const goals: Goal[] = [
    {
      id: 'goal_sem',
      type: 'SHORT_TERM',
      domain: 'SEM',
      title: 'Semester IV Instrumentation Exams (Target SGPA 9.2+)',
      targetDate: addDays(today, 110),
      priorityWeight: 5,
      startingLevel: 'INTERMEDIATE',
    },
    {
      id: 'goal_gate',
      type: 'LONG_TERM',
      domain: 'GATE',
      title: 'GATE Instrumentation (IN) — Top 250 AIR',
      targetDate: addDays(today, 405),
      priorityWeight: 5,
      startingLevel: 'INTERMEDIATE',
    },
    {
      id: 'goal_cyber',
      type: 'LONG_TERM',
      domain: 'CYBER',
      title: 'Offensive & Defensive Security + CTF Lab Readiness',
      targetDate: addDays(today, 240),
      priorityWeight: 4,
      startingLevel: 'BEGINNER',
    },
    {
      id: 'goal_ai',
      type: 'LONG_TERM',
      domain: 'AI',
      title: 'Applied AI/ML, TinyML & Automation Engineering',
      targetDate: addDays(today, 180),
      priorityWeight: 4,
      startingLevel: 'INTERMEDIATE',
    },
  ];

  const skillNodes: SkillNode[] = [
    // GATE IN (10 nodes across Tiers I-IV)
    {
      id: 'gate_t1_signals',
      domain: 'GATE',
      tier: 1,
      title: 'Signals & Systems Basics',
      description: 'CT/DT signals, LTI systems, convolution, stability, and causality.',
      prerequisites: [],
      status: 'completed',
      xpReward: 65,
      completedAt: addDays(today, -28),
    },
    {
      id: 'gate_t1_circuits',
      domain: 'GATE',
      tier: 1,
      title: 'Network Theorems & Op-Amps',
      description: 'Thevenin/Norton, nodal analysis, transient RC/RL, ideal op-amp stages.',
      prerequisites: [],
      status: 'completed',
      xpReward: 65,
      completedAt: addDays(today, -21),
    },
    {
      id: 'gate_t1_sensors',
      domain: 'GATE',
      tier: 1,
      title: 'Transducers & Bridges',
      description: 'RTD, thermocouples, strain gauges, LVDT, Wheatstone & Kelvin bridges.',
      prerequisites: [],
      status: 'completed',
      xpReward: 70,
      completedAt: addDays(today, -14),
    },
    {
      id: 'gate_t2_laplace',
      domain: 'GATE',
      tier: 2,
      title: 'Laplace & Transfer Functions',
      description: 'Block diagram reduction, signal flow graphs, Mason gain formula.',
      prerequisites: ['gate_t1_signals'],
      status: 'completed',
      xpReward: 85,
      completedAt: addDays(today, -9),
    },
    {
      id: 'gate_t2_pid',
      domain: 'GATE',
      tier: 2,
      title: 'PID Controllers & Feedback',
      description: 'Steady-state error, Routh-Hurwitz, P/PI/PID tuning & Ziegler-Nichols.',
      prerequisites: ['gate_t1_signals', 'gate_t1_circuits'],
      status: 'unlocked',
      xpReward: 95,
    },
    {
      id: 'gate_t2_signal_cond',
      domain: 'GATE',
      tier: 2,
      title: 'ADC/DAC & Signal Conditioning',
      description: 'Instrumentation amps, aliasing, SAR/Flash ADCs, active filters.',
      prerequisites: ['gate_t1_circuits', 'gate_t1_sensors'],
      status: 'unlocked',
      xpReward: 90,
    },
    {
      id: 'gate_t3_root_locus',
      domain: 'GATE',
      tier: 3,
      title: 'Root Locus & Stability',
      description: 'Breakaway points, angle/magnitude criteria, asymptotes, dominant poles.',
      prerequisites: ['gate_t2_laplace', 'gate_t2_pid'],
      status: 'locked',
      xpReward: 115,
    },
    {
      id: 'gate_t3_freq',
      domain: 'GATE',
      tier: 3,
      title: 'Frequency Response & Nyquist',
      description: 'Bode plots, GM/PM, polar plots, Nyquist stability contour.',
      prerequisites: ['gate_t2_laplace', 'gate_t2_pid'],
      status: 'locked',
      xpReward: 120,
    },
    {
      id: 'gate_t3_optical',
      domain: 'GATE',
      tier: 3,
      title: 'Optical & Analytical Instruments',
      description: 'Interferometry, spectrophotometers, laser sensors, pH & chromatography.',
      prerequisites: ['gate_t2_signal_cond'],
      status: 'locked',
      xpReward: 105,
    },
    {
      id: 'gate_t4_scada',
      domain: 'GATE',
      tier: 4,
      title: 'Process Control & PLC/SCADA',
      description: 'Cascade/feedforward control, valve sizing, ladder logic, DCS architecture.',
      prerequisites: ['gate_t3_root_locus', 'gate_t3_freq'],
      status: 'locked',
      xpReward: 160,
    },

    // CYBERSECURITY (9 nodes across Tiers I-IV)
    {
      id: 'cyb_t1_linux',
      domain: 'CYBER',
      tier: 1,
      title: 'Linux CLI & Permissions',
      description: 'Filesystem hierarchy, grep/awk/sed, systemd, ssh, sudoers & cron.',
      prerequisites: [],
      status: 'completed',
      xpReward: 60,
      completedAt: addDays(today, -24),
    },
    {
      id: 'cyb_t1_net',
      domain: 'CYBER',
      tier: 1,
      title: 'TCP/IP & Subnetting',
      description: 'OSI layers, CIDR math, ARP/DNS/DHCP, packet headers & tcpdump.',
      prerequisites: [],
      status: 'completed',
      xpReward: 65,
      completedAt: addDays(today, -12),
    },
    {
      id: 'cyb_t2_http',
      domain: 'CYBER',
      tier: 2,
      title: 'OWASP Top 10 & HTTP',
      description: 'Burp Suite intercepts, auth bypass, SQLi, XSS, CSRF, SSRF patterns.',
      prerequisites: ['cyb_t1_net'],
      status: 'unlocked',
      xpReward: 95,
    },
    {
      id: 'cyb_t2_recon',
      domain: 'CYBER',
      tier: 2,
      title: 'Recon & Enumeration',
      description: 'Nmap scripting, service fingerprinting, subdomain enum, SMB/SNMP.',
      prerequisites: ['cyb_t1_linux', 'cyb_t1_net'],
      status: 'unlocked',
      xpReward: 90,
    },
    {
      id: 'cyb_t2_bash',
      domain: 'CYBER',
      tier: 2,
      title: 'Log Parsing & Scripting',
      description: 'Automated triage with bash/python pipelines, regex, journalctl & SIEM.',
      prerequisites: ['cyb_t1_linux'],
      status: 'completed',
      xpReward: 80,
      completedAt: addDays(today, -5),
    },
    {
      id: 'cyb_t3_webpentest',
      domain: 'CYBER',
      tier: 3,
      title: 'Web Pentesting & API Audit',
      description: 'JWT flaws, IDOR chains, GraphQL/REST fuzzing, privilege escalation.',
      prerequisites: ['cyb_t2_http', 'cyb_t2_recon'],
      status: 'locked',
      xpReward: 120,
    },
    {
      id: 'cyb_t3_privesc',
      domain: 'CYBER',
      tier: 3,
      title: 'Linux PrivEsc & Hardening',
      description: 'SUID binaries, capabilities, kernel CVEs, firewall & SELinux posture.',
      prerequisites: ['cyb_t2_recon', 'cyb_t2_bash'],
      status: 'locked',
      xpReward: 115,
    },
    {
      id: 'cyb_t4_otsec',
      domain: 'CYBER',
      tier: 4,
      title: 'ICS / OT Security',
      description: 'Modbus/MQTT inspection, PLC threat modeling, air-gap defense.',
      prerequisites: ['cyb_t3_webpentest', 'cyb_t3_privesc'],
      status: 'locked',
      xpReward: 155,
    },
    {
      id: 'cyb_t4_redblue',
      domain: 'CYBER',
      tier: 4,
      title: 'Red/Blue Team Labs',
      description: 'Full CTF attack chains, packet forensics, incident response playbooks.',
      prerequisites: ['cyb_t3_webpentest', 'cyb_t3_privesc'],
      status: 'locked',
      xpReward: 165,
    },

    // AI / ML (9 nodes across Tiers I-IV)
    {
      id: 'ai_t1_python',
      domain: 'AI',
      tier: 1,
      title: 'Python & NumPy',
      description: 'Vectorized ops, broadcasting, OOP patterns, CLI tooling & venvs.',
      prerequisites: [],
      status: 'completed',
      xpReward: 60,
      completedAt: addDays(today, -30),
    },
    {
      id: 'ai_t1_math',
      domain: 'AI',
      tier: 1,
      title: 'Linear Algebra & Prob',
      description: 'Matrices, eigenvalues, SVD, Bayes theorem, distributions & gradients.',
      prerequisites: [],
      status: 'completed',
      xpReward: 70,
      completedAt: addDays(today, -18),
    },
    {
      id: 'ai_t2_ml',
      domain: 'AI',
      tier: 2,
      title: 'Supervised ML & Pandas',
      description: 'Feature engineering, regression, random forests, XGBoost, cross-val.',
      prerequisites: ['ai_t1_python', 'ai_t1_math'],
      status: 'completed',
      xpReward: 85,
      completedAt: addDays(today, -7),
    },
    {
      id: 'ai_t2_cv',
      domain: 'AI',
      tier: 2,
      title: 'OpenCV & Sensor Fusion',
      description: 'Frame preprocessing, Kalman filtering, MPU6050 IMU drift correction.',
      prerequisites: ['ai_t1_python', 'ai_t1_math'],
      status: 'unlocked',
      xpReward: 95,
    },
    {
      id: 'ai_t2_n8n',
      domain: 'AI',
      tier: 2,
      title: 'Workflow Automation & APIs',
      description: 'n8n nodes, webhooks, JSON schemas, retries & structured LLM routing.',
      prerequisites: ['ai_t1_python'],
      status: 'unlocked',
      xpReward: 85,
    },
    {
      id: 'ai_t3_pytorch',
      domain: 'AI',
      tier: 3,
      title: 'PyTorch & CNNs',
      description: 'Autograd, DataLoaders, residual nets, transfer learning & mixed prec.',
      prerequisites: ['ai_t2_ml', 'ai_t2_cv'],
      status: 'locked',
      xpReward: 120,
    },
    {
      id: 'ai_t3_rag',
      domain: 'AI',
      tier: 3,
      title: 'RAG & Vector Pipelines',
      description: 'Chunking strategies, dense embeddings, hybrid retrieval, eval metrics.',
      prerequisites: ['ai_t2_ml', 'ai_t2_n8n'],
      status: 'locked',
      xpReward: 115,
    },
    {
      id: 'ai_t4_tinyml',
      domain: 'AI',
      tier: 4,
      title: 'Edge TinyML & ESP32',
      description: 'INT8 quantization, TFLite Micro, on-device IMU anomaly inference.',
      prerequisites: ['ai_t3_pytorch'],
      status: 'locked',
      xpReward: 160,
    },
    {
      id: 'ai_t4_agents',
      domain: 'AI',
      tier: 4,
      title: 'Agentic AI Systems',
      description: 'Tool-calling loops, deterministic state graphs, guardrails & tracing.',
      prerequisites: ['ai_t3_rag'],
      status: 'locked',
      xpReward: 160,
    },
  ];

  const syllabusMaterials: SyllabusMaterial[] = [
    {
      id: 'mat_control_m3',
      driveFileId: 'drv_ctrl_003',
      subject: 'Control Systems',
      moduleName: 'Module 3: Root Locus & Stability',
      domain: 'GATE',
      rawText:
        'Root locus plots the locus of closed-loop poles as open-loop gain K varies from 0 to infinity. Branches begin at open-loop poles (K=0) and terminate at open-loop zeros (K=inf), with P-Z branches going to infinity along asymptotes centered at centroid sigma = (sum(poles) - sum(zeros)) / (P - Z). Breakaway points satisfy dK/ds = 0. A point s lies on the real-axis root locus iff an odd number of real open-loop poles and zeros lie to its right.',
      generatedQA: [
        {
          id: 'qa_rl_1',
          question: 'Where do root locus branches start (K = 0) and terminate (K = ∞)?',
          answer: 'They originate at the P open-loop poles (K = 0) and terminate at the Z finite open-loop zeros or infinity (P - Z branches go to ∞).',
          difficulty: 'EASY',
          keyFormula: 'Branches to ∞ = P − Z',
          options: [
            'Start at open-loop poles; terminate at zeros or ∞',
            'Start at closed-loop zeros; terminate at origin',
            'Start at centroid; terminate at imaginary axis',
            'Start at unity circle; terminate at jω axis',
          ],
          correctIndex: 0,
        },
        {
          id: 'qa_rl_2',
          question: 'Write the formula for the asymptote centroid (σ_a) and angles (θ_a).',
          answer: 'Centroid σ_a = (Σ real parts of poles − Σ real parts of zeros) / (P − Z). Angles θ_a = (2k + 1) × 180° / (P − Z) for k = 0, 1, ..., P−Z−1.',
          difficulty: 'MEDIUM',
          keyFormula: 'σ_a = (Σp − Σz) / (P − Z)',
          options: [
            'σ_a = (Σp − Σz) / (P − Z), θ_a = (2k+1)180°/(P−Z)',
            'σ_a = (Σp + Σz) / (P + Z), θ_a = 2k·180°/(P−Z)',
            'σ_a = Σp × Σz, θ_a = 90°/(P−Z)',
            'σ_a = P / Z, θ_a = 360°/P',
          ],
          correctIndex: 0,
        },
        {
          id: 'qa_rl_3',
          question: 'What is the angle criterion for a point s to belong to the standard negative-feedback root locus?',
          answer: 'The net phase contribution ∠G(s)H(s) must equal an odd multiple of ±180°, i.e., (2k + 1)180°.',
          difficulty: 'MEDIUM',
          keyFormula: '∠G(s)H(s) = ±(2k + 1)180°',
          options: [
            'Odd multiple of ±180°',
            'Even multiple of ±180°',
            'Exact multiple of 90°',
            'Zero radians strictly',
          ],
          correctIndex: 0,
        },
        {
          id: 'qa_rl_4',
          question: 'How do you locate real-axis breakaway or break-in points mathematically?',
          answer: 'Solve 1 + K·G(s)H(s) = 0 for K(s), then set dK/ds = 0 and retain only roots that lie on the valid real-axis locus.',
          difficulty: 'HARD',
          keyFormula: 'dK / ds = 0  (where K = −1 / G(s)H(s))',
          options: [
            'Set dK/ds = 0 and validate on real-axis locus',
            'Set G(s)H(s) = +1 directly',
            'Take second derivative of phase only',
            'Find roots of numerator polynomial only',
          ],
          correctIndex: 0,
        },
      ],
      updatedAt: addDays(today, -1) + 'T11:20:00.000Z',
    },
    {
      id: 'mat_sensors_m2',
      driveFileId: 'drv_sens_002',
      subject: 'Sensors & Transducers',
      moduleName: 'Module 2: RTD & Thermocouples',
      domain: 'SEM',
      rawText:
        'RTDs (like Pt100) measure temperature via positive temperature coefficient of resistance: R(T) = R0(1 + alpha*DeltaT). A 3-wire or 4-wire Wheatstone bridge eliminates lead-wire resistance error. Thermocouples work on the Seebeck effect producing millivolt EMF proportional to temperature difference between hot and cold junctions; Cold Junction Compensation (CJC) is essential. RTDs are more linear and accurate below 600 C, whereas thermocouples tolerate extreme ranges above 1500 C.',
      generatedQA: [
        {
          id: 'qa_rtd_1',
          question: 'Which physical effect powers a thermocouple, and why is CJC mandatory?',
          answer: 'The Seebeck effect produces EMF proportional to (T_hot − T_cold). Cold Junction Compensation accounts for ambient temperature drift at the reference junction.',
          difficulty: 'EASY',
          keyFormula: 'E ≈ S · (T_hot − T_cold)',
          options: [
            'Seebeck effect; corrects ambient drift at reference junction',
            'Hall effect; amplifies AC ripple',
            'Piezoelectric effect; linearizes resistance',
            'Joule heating; removes parasitic inductance',
          ],
          correctIndex: 0,
        },
        {
          id: 'qa_rtd_2',
          question: 'How does a 3-wire bridge mitigate lead-wire error in a Pt100 RTD?',
          answer: 'Two matched lead resistances sit in adjacent arms of the Wheatstone bridge so equal lead-wire changes cancel out identically.',
          difficulty: 'MEDIUM',
          keyFormula: 'R_lead1 = R_lead2 (adjacent arms cancel)',
          options: [
            'Places matched leads in adjacent bridge arms to cancel',
            'Shorts the RTD during calibration cycles',
            'Converts resistance directly into frequency',
            'Doubles the excitation current through the sensor',
          ],
          correctIndex: 0,
        },
        {
          id: 'qa_rtd_3',
          question: 'Compare RTD vs Thermocouple selection at 1100°C furnace monitoring.',
          answer: 'Choose a Thermocouple (e.g., Type K or Type S). RTDs drift and degrade at extreme temperatures while thermocouples handle 1100–1600°C with fast response.',
          difficulty: 'MEDIUM',
          keyFormula: 'Pt100: −200..650°C | Type K: −200..1260°C',
          options: [
            'Thermocouple (wider high-temp ceiling & faster response)',
            'Pt100 RTD (immune to high heat above 1000°C)',
            'NTC Thermistor (linear above 1200°C)',
            'LVDT sensor (measures Seebeck voltage)',
          ],
          correctIndex: 0,
        },
      ],
      updatedAt: addDays(today, -2) + 'T15:10:00.000Z',
    },
    {
      id: 'mat_cyber_m1',
      driveFileId: 'drv_cyb_001',
      subject: 'Network Security',
      moduleName: 'Module 1: TCP/IP Subnetting & CIDR',
      domain: 'CYBER',
      rawText:
        'CIDR notation /n reserves n network bits and (32-n) host bits in IPv4. Usable host count = 2^(32-n) - 2 (subtracting network ID and broadcast address). Block size in the active octet equals 256 minus the subnet mask value in that octet.',
      generatedQA: [
        {
          id: 'qa_net_1',
          question: 'How many usable host IPv4 addresses exist in a /26 subnet?',
          answer: '32 − 26 = 6 host bits → 2⁶ − 2 = 62 usable hosts (block size 64).',
          difficulty: 'EASY',
          keyFormula: 'Usable = 2^(32−n) − 2 = 62',
          options: ['62 usable hosts', '64 usable hosts', '30 usable hosts', '126 usable hosts'],
          correctIndex: 0,
        },
        {
          id: 'qa_net_2',
          question: 'What is the subnet mask corresponding to CIDR /27?',
          answer: '255.255.255.224 (3 borrowed bits in fourth octet: 128 + 64 + 32 = 224).',
          difficulty: 'EASY',
          keyFormula: '/27 → 255.255.255.224',
          options: ['255.255.255.224', '255.255.255.192', '255.255.255.240', '255.255.255.248'],
          correctIndex: 0,
        },
        {
          id: 'qa_net_3',
          question: 'Find the broadcast address for 192.168.10.74/28.',
          answer: 'Block size is 16. Subnets: .64, .80. So .74 falls in 192.168.10.64/28; broadcast is 192.168.10.79.',
          difficulty: 'MEDIUM',
          keyFormula: 'Block = 256 − 240 = 16',
          options: ['192.168.10.79', '192.168.10.80', '192.168.10.63', '192.168.10.95'],
          correctIndex: 0,
        },
        {
          id: 'qa_net_4',
          question: 'Which smallest CIDR prefix can accommodate 500 host devices in one LAN?',
          answer: '/23 provides 2⁹ − 2 = 510 usable hosts. (/24 only provides 254.)',
          difficulty: 'MEDIUM',
          keyFormula: '2^9 − 2 = 510 ≥ 500 → /23',
          options: ['/23', '/24', '/22', '/25'],
          correctIndex: 0,
        },
        {
          id: 'qa_net_5',
          question: 'In a TCP 3-way handshake, what flags are exchanged in order?',
          answer: 'Client sends SYN → Server replies SYN-ACK → Client responds ACK.',
          difficulty: 'EASY',
          keyFormula: 'SYN → SYN-ACK → ACK',
          options: ['SYN → SYN-ACK → ACK', 'ACK → SYN → FIN', 'SYN → ACK → RST', 'PSH → SYN-ACK → ACK'],
          correctIndex: 0,
        },
      ],
      updatedAt: addDays(today, -3) + 'T18:00:00.000Z',
    },
    {
      id: 'mat_ai_m2',
      driveFileId: 'drv_ai_002',
      subject: 'Applied ML & Embedded AI',
      moduleName: 'Module 2: Edge TinyML & Quantization',
      domain: 'AI',
      rawText:
        'Post-training INT8 quantization maps FP32 weights/activations to 8-bit integers via scale S and zero-point Z: q = round(r/S) + Z. This shrinks model flash size by ~4x and slashes SRAM usage for ESP32/Cortex-M deployment while retaining >98% accuracy on well-calibrated representative datasets.',
      generatedQA: [
        {
          id: 'qa_tml_1',
          question: 'By roughly what factor does INT8 quantization reduce model weight memory compared to FP32?',
          answer: 'Approximately 4× smaller (8 bits vs 32 bits per parameter), enabling microcontroller flash deployment.',
          difficulty: 'EASY',
          keyFormula: 'Size ratio ≈ 32 / 8 = 4×',
          options: ['~4× reduction', '~2× reduction', '~16× reduction', 'No flash change'],
          correctIndex: 0,
        },
        {
          id: 'qa_tml_2',
          question: 'Why is a representative dataset needed during full integer post-training quantization?',
          answer: 'To calibrate dynamic activation min/max ranges so scale S and zero-point Z minimize clipping distortion.',
          difficulty: 'HARD',
          keyFormula: 'q = round(r / S) + Z',
          options: [
            'To calibrate activation min/max ranges for scale & zero-point',
            'To retrain all convolutional kernels from scratch',
            'To remove the output softmax layer',
            'To encrypt model weights inside SRAM',
          ],
          correctIndex: 0,
        },
      ],
      updatedAt: addDays(today, -4) + 'T14:45:00.000Z',
    },
  ];

  const projects: Project[] = [
    {
      id: 'proj_roadguard',
      title: 'RoadGuard',
      description: 'ESP32 + MPU6050 pothole & harsh-event telemetry unit with edge anomaly detection.',
      skillTags: ['esp32', 'mpu6050', 'sensors', 'tinyml', 'opencv', 'python'],
      status: 'ACTIVE',
      domain: 'AI',
    },
    {
      id: 'proj_flowmate',
      title: 'Flowmate Automations',
      description: 'n8n workflow suite automating syllabus capture, alerts, and daily research digests.',
      skillTags: ['n8n', 'llm', 'rag', 'automation', 'api', 'webhook'],
      status: 'ACTIVE',
      domain: 'AI',
    },
    {
      id: 'proj_ctflab',
      title: 'CTF Study Lab',
      description: 'Local Docker lab for Linux log parsing, subnetting drills, and OWASP exploitation.',
      skillTags: ['linux', 'grep', 'awk', 'networking', 'tcp', 'subnetting', 'owasp', 'ctf'],
      status: 'ACTIVE',
      domain: 'CYBER',
    },
  ];

  const milestones: Milestone[] = [
    {
      id: 'ms_rg_calib',
      projectId: 'proj_roadguard',
      title: 'IMU Signal Filtering & Thresholding',
      skillTags: ['sensors', 'mpu6050', 'filter', 'esp32', 'rtd'],
      progressPct: 60,
      targetCount: 5,
      completedCount: 3,
      artifacts: [
        {
          id: 'art_rg_1',
          label: 'Complementary filter test script',
          ref: 'roadguard/firmware/imu_filter.ino',
          addedAt: addDays(today, -5),
        },
      ],
    },
    {
      id: 'ms_rg_tinyml',
      projectId: 'proj_roadguard',
      title: 'INT8 Pothole Classifier Deployment',
      skillTags: ['tinyml', 'quantization', 'python', 'pytorch'],
      progressPct: 25,
      targetCount: 4,
      completedCount: 1,
      artifacts: [],
    },
    {
      id: 'ms_fm_rag',
      projectId: 'proj_flowmate',
      title: 'Syllabus Webhook → Q&A JSON Router',
      skillTags: ['n8n', 'llm', 'rag', 'api'],
      progressPct: 50,
      targetCount: 4,
      completedCount: 2,
      artifacts: [
        {
          id: 'art_fm_1',
          label: 'n8n workflow export',
          ref: 'flowmate/workflows/drive_qa_router.json',
          addedAt: addDays(today, -3),
        },
      ],
    },
    {
      id: 'ms_ctf_logs',
      projectId: 'proj_ctflab',
      title: 'Automated SSH & Auth Log Triage',
      skillTags: ['linux', 'grep', 'awk', 'networking', 'subnetting'],
      progressPct: 66,
      targetCount: 3,
      completedCount: 2,
      artifacts: [
        {
          id: 'art_ctf_1',
          label: 'Auth log parser one-liner pack',
          ref: 'ctf-lab/scripts/triage_auth.sh',
          addedAt: addDays(today, -2),
        },
      ],
    },
  ];

  const retentionLedger: RetentionItem[] = [
    {
      id: 'ret_subnetting',
      conceptTitle: 'TCP/IP Subnetting & CIDR',
      domain: 'CYBER',
      intervalDays: 7,
      easeFactor: 2.5,
      reps: 1,
      nextReviewDate: today, // Due TODAY -> spawns Boss Quiz!
      lastScore: 78,
      syllabusMaterialId: 'mat_cyber_m1',
      questions: syllabusMaterials[2].generatedQA,
    },
    {
      id: 'ret_root_locus',
      conceptTitle: 'Root Locus Asymptotes & Breakaway',
      domain: 'GATE',
      intervalDays: 30,
      easeFactor: 2.6,
      reps: 2,
      nextReviewDate: addDays(today, 5),
      lastScore: 88,
      syllabusMaterialId: 'mat_control_m3',
      questions: syllabusMaterials[0].generatedQA,
    },
    {
      id: 'ret_rtd',
      conceptTitle: 'RTD 3-Wire Bridge vs Thermocouple',
      domain: 'SEM',
      intervalDays: 60,
      easeFactor: 2.7,
      reps: 3,
      nextReviewDate: addDays(today, 24),
      lastScore: 92,
      syllabusMaterialId: 'mat_sensors_m2',
      questions: syllabusMaterials[1].generatedQA,
    },
  ];

  const tasks: Task[] = [
    // P1 CRITICAL
    {
      id: 'task_boss_subnet',
      title: 'BOSS QUIZ: TCP/IP Subnetting — 5 Qs',
      microDeliverable: 'Retention Dungeon gate. Score ≥80% for +25 XP bonus.',
      priority: 'P1',
      domain: 'CYBER',
      retentionId: 'ret_subnetting',
      syllabusMaterialId: 'mat_cyber_m1',
      projectMilestoneId: 'ms_ctf_logs',
      taskType: 'quiz',
      xpReward: calculateQuestXp(20, 'P1', 'quiz'),
      estimatedMin: 20,
      actualMin: 0,
      completed: false,
      createdAt: nowIso,
      dueDate: today,
      tags: ['networking', 'subnetting', 'tcp'],
    },
    {
      id: 'task_gate_rootlocus',
      title: 'Solve 15 GATE IN PYQs: Root Locus',
      microDeliverable: 'Focus on breakaway points & imaginary-axis crossing via Routh.',
      priority: 'P1',
      domain: 'GATE',
      skillNodeId: 'gate_t2_pid',
      syllabusMaterialId: 'mat_control_m3',
      taskType: 'study',
      xpReward: calculateQuestXp(45, 'P1', 'study'),
      estimatedMin: 45,
      actualMin: 0,
      completed: false,
      createdAt: nowIso,
      dueDate: today,
      tags: ['gate', 'control', 'root locus'],
    },
    {
      id: 'task_sem_rtd',
      title: 'Complete RTD vs Thermocouple Q&A',
      microDeliverable: '15m Forge Link [RoadGuard]: Verify sensor bridge error bounds for ESP32 ADC.',
      priority: 'P1',
      domain: 'SEM',
      syllabusMaterialId: 'mat_sensors_m2',
      projectMilestoneId: 'ms_rg_calib',
      taskType: 'qa',
      xpReward: calculateQuestXp(30, 'P1', 'qa'),
      estimatedMin: 30,
      actualMin: 0,
      completed: false,
      createdAt: nowIso,
      dueDate: today,
      tags: ['rtd', 'sensors', 'sem'],
    },

    // P2 MAIN
    {
      id: 'task_cyber_grep',
      title: 'Practice Linux grep/awk log parsing',
      microDeliverable: '15m Forge Link [CTF Study Lab]: Extract failed SSH IPs from sample auth.log.',
      priority: 'P2',
      domain: 'CYBER',
      projectMilestoneId: 'ms_ctf_logs',
      taskType: 'project',
      xpReward: calculateQuestXp(35, 'P2', 'project'),
      estimatedMin: 35,
      actualMin: 0,
      completed: false,
      createdAt: nowIso,
      dueDate: today,
      tags: ['linux', 'grep', 'awk', 'ctf'],
    },
    {
      id: 'task_ai_tinyml',
      title: 'Benchmark MPU6050 INT8 quantization pipeline',
      microDeliverable: '15m Forge Link [RoadGuard]: Log FP32 vs INT8 flash footprint on dataset.',
      priority: 'P2',
      domain: 'AI',
      skillNodeId: 'ai_t2_cv',
      projectMilestoneId: 'ms_rg_tinyml',
      syllabusMaterialId: 'mat_ai_m2',
      taskType: 'project',
      xpReward: calculateQuestXp(40, 'P2', 'project'),
      estimatedMin: 40,
      actualMin: 0,
      completed: false,
      createdAt: nowIso,
      dueDate: today,
      tags: ['tinyml', 'mpu6050', 'quantization', 'python'],
    },
    {
      id: 'task_gate_adc_long',
      title: 'GATE Signal Conditioning: Full ADC/DAC & Filter Sprint',
      microDeliverable: 'Calibrated duration exceeds 90m — ideal candidate for [ AUTO-SPLIT ].',
      priority: 'P2',
      domain: 'GATE',
      skillNodeId: 'gate_t2_signal_cond',
      taskType: 'study',
      xpReward: calculateQuestXp(80, 'P2', 'study'),
      estimatedMin: 80,
      actualMin: 0,
      completed: false,
      createdAt: nowIso,
      dueDate: today,
      tags: ['gate', 'adc', 'sensors'],
    },

    // P3 SIDE
    {
      id: 'task_fm_n8n',
      title: 'Refactor Flowmate webhook retry JSON node',
      microDeliverable: '15m Forge Link [Flowmate Automations]: Test exponential backoff on HTTP 429.',
      priority: 'P3',
      domain: 'AI',
      projectMilestoneId: 'ms_fm_rag',
      taskType: 'project',
      xpReward: calculateQuestXp(25, 'P3', 'project'),
      estimatedMin: 25,
      actualMin: 0,
      completed: false,
      createdAt: nowIso,
      dueDate: today,
      tags: ['n8n', 'api', 'llm'],
    },
    {
      id: 'task_sem_formulas',
      title: 'Flashcard drill: Bridge sensitivity formulas',
      priority: 'P3',
      domain: 'SEM',
      taskType: 'qa',
      xpReward: calculateQuestXp(20, 'P3', 'qa'),
      estimatedMin: 20,
      actualMin: 0,
      completed: false,
      createdAt: nowIso,
      dueDate: today,
      tags: ['sensors', 'bridge'],
    },

    // Already cleared today (makes the Cleared Log & XP bar feel immediately alive)
    {
      id: 'task_done_morning',
      title: 'Review Laplace Transform ROC properties',
      priority: 'P2',
      domain: 'GATE',
      taskType: 'qa',
      xpReward: 48,
      estimatedMin: 30,
      actualMin: 32,
      frictionReason: 'CLEAN',
      completed: true,
      completedAt: today + 'T07:12:00.000Z',
      createdAt: today + 'T06:30:00.000Z',
      dueDate: today,
      tags: ['gate', 'laplace'],
    },
    {
      id: 'task_done_burp',
      title: 'Configure Burp Suite proxy scope for local lab',
      priority: 'P3',
      domain: 'CYBER',
      taskType: 'study',
      xpReward: 32,
      estimatedMin: 20,
      actualMin: 19,
      frictionReason: 'CLEAN',
      completed: true,
      completedAt: today + 'T07:28:00.000Z',
      createdAt: today + 'T07:05:00.000Z',
      dueDate: today,
      tags: ['owasp', 'http'],
    },
  ];

  // Seed 28 days of realistic XP + timing history (supports heatmap & 3-week calibration)
  const xpHistory: XpHistoryEntry[] = [
    {
      id: 'xph_today_1',
      date: today,
      xpEarned: 48,
      domain: 'GATE',
      taskId: 'task_done_morning',
      estimatedMin: 30,
      actualMin: 32,
      frictionReason: 'CLEAN',
      label: 'Review Laplace Transform ROC properties',
    },
    {
      id: 'xph_today_2',
      date: today,
      xpEarned: 32,
      domain: 'CYBER',
      taskId: 'task_done_burp',
      estimatedMin: 20,
      actualMin: 19,
      frictionReason: 'CLEAN',
      label: 'Configure Burp Suite proxy scope',
    },
  ];

  const seedPattern: Array<{
    offset: number;
    domain: XpHistoryEntry['domain'];
    xp: number;
    est: number;
    act: number;
    friction: XpHistoryEntry['frictionReason'];
    label: string;
  }> = [
    { offset: 1, domain: 'GATE', xp: 95, est: 45, act: 58, friction: 'SCOPE', label: 'Routh-Hurwitz special cases' },
    { offset: 1, domain: 'AI', xp: 70, est: 35, act: 34, friction: 'CLEAN', label: 'MPU6050 sampling script' },
    { offset: 2, domain: 'CYBER', xp: 85, est: 40, act: 46, friction: 'DISTRACTED', label: 'Nmap NSE script lab' },
    { offset: 2, domain: 'SEM', xp: 55, est: 30, act: 29, friction: 'CLEAN', label: 'LVDT calibration notes' },
    { offset: 3, domain: 'GATE', xp: 110, est: 50, act: 64, friction: 'SCOPE', label: 'Block diagram Mason formula' },
    { offset: 3, domain: 'AI', xp: 60, est: 30, act: 28, friction: 'CLEAN', label: 'n8n webhook auth node' },
    { offset: 4, domain: 'CYBER', xp: 90, est: 45, act: 50, friction: 'CLEAN', label: 'Bash auth.log regex' },
    { offset: 5, domain: 'SEM', xp: 65, est: 30, act: 35, friction: 'ENERGY', label: 'Wheatstone bridge errors' },
    { offset: 5, domain: 'GATE', xp: 80, est: 40, act: 51, friction: 'SCOPE', label: 'Time response 2nd-order PYQs' },
    { offset: 6, domain: 'AI', xp: 85, est: 40, act: 44, friction: 'CLEAN', label: 'OpenCV lane mask tuning' },
    { offset: 7, domain: 'CYBER', xp: 75, est: 35, act: 38, friction: 'CLEAN', label: 'CIDR drills' },
    { offset: 8, domain: 'GATE', xp: 105, est: 45, act: 55, friction: 'SCOPE', label: 'Op-amp integrator/diff PYQs' },
    { offset: 9, domain: 'SEM', xp: 50, est: 25, act: 24, friction: 'CLEAN', label: 'Thermistor Steinhart-Hart' },
    { offset: 11, domain: 'AI', xp: 90, est: 40, act: 42, friction: 'CLEAN', label: 'Pandas sensor CSV cleanup' },
    { offset: 12, domain: 'GATE', xp: 100, est: 45, act: 52, friction: 'DISTRACTED', label: 'Fourier series symmetry' },
    { offset: 13, domain: 'CYBER', xp: 60, est: 30, act: 33, friction: 'ENERGY', label: 'Wireshark HTTP captures' },
    { offset: 15, domain: 'GATE', xp: 85, est: 40, act: 48, friction: 'SCOPE', label: 'Transient RC/RL circuits' },
    { offset: 16, domain: 'AI', xp: 75, est: 35, act: 36, friction: 'CLEAN', label: 'XGBoost feature sweep' },
    { offset: 18, domain: 'SEM', xp: 70, est: 35, act: 38, friction: 'CLEAN', label: 'Strain gauge factor' },
    { offset: 19, domain: 'CYBER', xp: 80, est: 40, act: 42, friction: 'CLEAN', label: 'Linux sudoers audit' },
    { offset: 21, domain: 'GATE', xp: 65, est: 35, act: 40, friction: 'ENERGY', label: 'Thevenin equivalents' },
    { offset: 23, domain: 'AI', xp: 95, est: 45, act: 46, friction: 'CLEAN', label: 'NumPy matrix broadcasting' },
    { offset: 25, domain: 'SEM', xp: 60, est: 30, act: 31, friction: 'CLEAN', label: 'Static characteristics' },
    { offset: 26, domain: 'CYBER', xp: 70, est: 35, act: 37, friction: 'CLEAN', label: 'Basic tcpdump filters' },
  ];

  seedPattern.forEach((p, i) => {
    xpHistory.push({
      id: `xph_seed_${i}`,
      date: addDays(today, -p.offset),
      xpEarned: p.xp,
      domain: p.domain,
      estimatedMin: p.est,
      actualMin: p.act,
      frictionReason: p.friction,
      label: p.label,
    });
  });

  const preflightLogs: PreflightLog[] = [
    {
      id: 'pf_yesterday',
      date: addDays(today, -1),
      fixedBlocks: [
        { label: 'College Lectures', hours: 5, active: true },
        { label: 'Instrumentation Lab', hours: 2, active: true },
        { label: 'Commute', hours: 1, active: false },
      ],
      upcomingExams: [{ subject: 'Sensors & Transducers Mid-Sem', daysUntil: 28, urgency: 'MEDIUM' }],
      socialPlans: ['Gym'],
      calculatedMode: 'NORMAL',
      notes: 'Steady day. Cleared P1 root locus block cleanly.',
      createdAt: addDays(today, -1) + 'T21:05:00.000Z',
    },
  ];

  return {
    userProfile,
    linkedFolders,
    goals,
    skillNodes,
    syllabusMaterials,
    projects,
    milestones,
    tasks,
    retentionLedger,
    preflightLogs,
    xpHistory,
  };
}

let seedPromise: Promise<void> | null = null;

export async function seedDatabaseIfEmpty(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const existing = await db.userProfile.count();
    if (existing > 0) return;
    await resetAndSeedDatabase();
  })();
  return seedPromise;
}

export async function resetAndSeedDatabase(): Promise<void> {
  const data = buildSeedData();
  await db.transaction(
    'rw',
    [
      db.userProfile,
      db.linkedFolders,
      db.goals,
      db.skillNodes,
      db.syllabusMaterials,
      db.projects,
      db.milestones,
      db.tasks,
      db.retentionLedger,
      db.preflightLogs,
      db.xpHistory,
    ],
    async () => {
      await Promise.all([
        db.userProfile.clear(),
        db.linkedFolders.clear(),
        db.goals.clear(),
        db.skillNodes.clear(),
        db.syllabusMaterials.clear(),
        db.projects.clear(),
        db.milestones.clear(),
        db.tasks.clear(),
        db.retentionLedger.clear(),
        db.preflightLogs.clear(),
        db.xpHistory.clear(),
      ]);
      await db.userProfile.add(data.userProfile);
      await db.linkedFolders.bulkAdd(data.linkedFolders);
      await db.goals.bulkAdd(data.goals);
      await db.skillNodes.bulkAdd(data.skillNodes);
      await db.syllabusMaterials.bulkAdd(data.syllabusMaterials);
      await db.projects.bulkAdd(data.projects);
      await db.milestones.bulkAdd(data.milestones);
      await db.tasks.bulkAdd(data.tasks);
      await db.retentionLedger.bulkAdd(data.retentionLedger);
      await db.preflightLogs.bulkAdd(data.preflightLogs);
      await db.xpHistory.bulkAdd(data.xpHistory);
    }
  );
}
