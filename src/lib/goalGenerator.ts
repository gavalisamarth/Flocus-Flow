import type { Goal, SkillNode, Task } from '../types/models';
import { makeId, toLocalDateKey } from './dateUtils';

export const GOAL_COLORS = [
  '#4F8CFF', // focus blue
  '#22C55E', // sage green
  '#F59E0B', // warm amber
  '#A855F7', // soft violet
  '#EF4444', // muted crimson
  '#14B8A6', // calm teal
];

interface NodeTemplate {
  tier: 1 | 2 | 3 | 4;
  title: string;
  description: string;
}

function pickTemplates(goalTitle: string): NodeTemplate[] {
  const lower = goalTitle.toLowerCase();

  if (lower.includes('gate') || lower.includes('instrumentation')) {
    return [
      { tier: 1, title: 'Signals & Systems Basics', description: 'CT/DT signals, LTI systems, convolution, causality.' },
      { tier: 1, title: 'Network Theorems & Op-Amps', description: 'Thevenin/Norton, nodal analysis, transient circuits.' },
      { tier: 2, title: 'Sensors & Transducers', description: 'RTD, thermocouples, strain gauges, LVDT, bridges.' },
      { tier: 2, title: 'Control Systems & PID', description: 'Transfer functions, steady-state error, Routh-Hurwitz, PID.' },
      { tier: 3, title: 'Root Locus & Frequency Response', description: 'Bode plots, gain/phase margins, Nyquist stability.' },
      { tier: 3, title: 'Signal Conditioning & ADC/DAC', description: 'Instrumentation amps, active filters, quantization.' },
      { tier: 4, title: 'Process Control & PLC/SCADA', description: 'Cascade/feedforward control, industrial loops, mocks.' },
    ];
  }

  if (lower.includes('cyber') || lower.includes('security') || lower.includes('ctf')) {
    return [
      { tier: 1, title: 'Linux CLI & Permissions', description: 'Shell basics, grep/awk, users, systemd, SSH.' },
      { tier: 1, title: 'Networking & TCP/IP', description: 'OSI model, CIDR subnetting, DNS, HTTP, packets.' },
      { tier: 2, title: 'Recon & Enumeration', description: 'Nmap scanning, service fingerprinting, directory enum.' },
      { tier: 2, title: 'OWASP Top 10 Fundamentals', description: 'SQLi, XSS, CSRF, broken auth, SSRF patterns.' },
      { tier: 3, title: 'Web Testing & Log Analysis', description: 'Burp Suite workflows, auth log triage, regex scripts.' },
      { tier: 3, title: 'Linux Privilege Escalation', description: 'SUID, capabilities, cron jobs, kernel checks.' },
      { tier: 4, title: 'End-to-End CTF & Defense Labs', description: 'Full lab writeups, hardening checklists, incident notes.' },
    ];
  }

  if (lower.includes('ai') || lower.includes('ml') || lower.includes('machine learning')) {
    return [
      { tier: 1, title: 'Python & NumPy Foundations', description: 'Data structures, vectorization, virtual environments.' },
      { tier: 1, title: 'Linear Algebra & Probability', description: 'Matrices, eigenvalues, Bayes rule, distributions.' },
      { tier: 2, title: 'Data Prep & Supervised ML', description: 'Pandas pipelines, regression, trees, cross-validation.' },
      { tier: 2, title: 'APIs & Automation Workflows', description: 'REST APIs, webhooks, JSON schemas, orchestration.' },
      { tier: 3, title: 'PyTorch & Neural Networks', description: 'Tensors, autograd, CNNs, fine-tuning, evaluation.' },
      { tier: 3, title: 'RAG & Applied LLM Pipelines', description: 'Chunking, embeddings, retrieval evals, prompting.' },
      { tier: 4, title: 'Edge Deployment & Projects', description: 'Quantization, TinyML / production serving, benchmarks.' },
    ];
  }

  if (lower.includes('semester') || lower.includes('exam')) {
    return [
      { tier: 1, title: 'Collect Syllabus & Past Papers', description: 'Map every unit weightage and recurring questions.' },
      { tier: 2, title: 'Core Concept Notes & Formulas', description: 'Summarize high-yield definitions and derivations.' },
      { tier: 3, title: 'Previous Year Question Drills', description: 'Solve past paper problems under timed conditions.' },
      { tier: 4, title: 'Full Mock & Weak-Spot Review', description: 'Review mistakes and condense final revision sheets.' },
    ];
  }

  // Clean universal 4-tier roadmap for any custom user goal
  return [
    { tier: 1, title: `${goalTitle}: Core Fundamentals`, description: 'Key terminology, baseline mental models, and setup.' },
    { tier: 2, title: `${goalTitle}: Applied Foundations`, description: 'Guided practice exercises and essential tools.' },
    { tier: 3, title: `${goalTitle}: Intermediate Practice`, description: 'Real-world problems, drills, and debugging.' },
    { tier: 4, title: `${goalTitle}: Mastery & Synthesis`, description: 'Independent projects, mock tests, or shipping work.' },
  ];
}

export function generateSkillTreeForGoal(goal: Goal): SkillNode[] {
  const templates = pickTemplates(goal.title);
  const startCompletedTier =
    goal.startingLevel === 'advanced' ? 2 : goal.startingLevel === 'intermediate' ? 1 : 0;

  const nodes: SkillNode[] = [];
  let prevTierIds: string[] = [];
  let currentTier = 0;
  let currentTierIds: string[] = [];

  templates.forEach((tpl, idx) => {
    if (tpl.tier !== currentTier) {
      if (currentTier !== 0) {
        prevTierIds = [...currentTierIds];
        currentTierIds = [];
      }
      currentTier = tpl.tier;
    }

    const id = makeId(`node_${goal.id.slice(-4)}`);
    const status: SkillNode['status'] =
      tpl.tier <= startCompletedTier
        ? 'completed'
        : tpl.tier === startCompletedTier + 1 || prevTierIds.length === 0
          ? 'unlocked'
          : 'locked';

    nodes.push({
      id,
      goalId: goal.id,
      tier: tpl.tier,
      title: tpl.title,
      description: tpl.description,
      prerequisites: [...prevTierIds],
      status,
      order: idx,
    });
    currentTierIds.push(id);
  });

  return nodes;
}

export function generateStarterTasksForGoal(goal: Goal, nodes: SkillNode[]): Task[] {
  const today = toLocalDateKey();
  const firstUnlocked = nodes.find((n) => n.status === 'unlocked') || nodes[0];
  if (!firstUnlocked) return [];

  const priority =
    goal.type === 'short_term' || goal.priority === 'high'
      ? 'P1'
      : goal.priority === 'medium'
        ? 'P2'
        : 'P3';

  return [
    {
      id: makeId('task'),
      goalId: goal.id,
      title: firstUnlocked.title,
      notes: firstUnlocked.description,
      priority,
      taskType: goal.type === 'short_term' ? 'qa' : 'study',
      skillNodeId: firstUnlocked.id,
      estimatedMin: priority === 'P1' ? 40 : 30,
      actualMin: 0,
      completed: false,
      createdAt: new Date().toISOString(),
      dueDate: today,
      tags: goal.title
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 2),
    },
  ];
}
