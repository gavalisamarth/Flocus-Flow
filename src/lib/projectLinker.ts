import type { Milestone, Project } from '../types/models';

export interface MilestoneMatch {
  project: Project;
  milestone: Milestone;
  matchedTags: string[];
}

export function matchTaskToMilestone(
  title: string,
  tags: string[],
  projects: Project[],
  milestones: Milestone[]
): MilestoneMatch | null {
  const words = new Set<string>(
    [...tags, ...title.split(/[^a-zA-Z0-9+#]+/)]
      .map((s) => s.toLowerCase().trim())
      .filter((s) => s.length >= 2)
  );

  let best: (MilestoneMatch & { score: number }) | null = null;

  for (const ms of milestones) {
    if (ms.progressPct >= 100) continue;
    const project = projects.find((p) => p.id === ms.projectId && p.status === 'active');
    if (!project) continue;

    const allTags = Array.from(
      new Set([...ms.skillTags, ...project.skillTags].map((t) => t.toLowerCase()))
    );
    const matchedTags = allTags.filter((tag) => {
      if (words.has(tag)) return true;
      for (const w of words) {
        if (Math.min(w.length, tag.length) >= 3 && (w.includes(tag) || tag.includes(w))) {
          return true;
        }
      }
      return false;
    });

    if (matchedTags.length === 0) continue;
    const score = matchedTags.length;
    if (!best || score > best.score) {
      best = { project, milestone: ms, matchedTags, score };
    }
  }

  return best ? { project: best.project, milestone: best.milestone, matchedTags: best.matchedTags } : null;
}

export function buildMicroDeliverable(projectTitle: string, milestoneTitle: string): string {
  return `Apply: 15-min deliverable for ${projectTitle} — ${milestoneTitle}`;
}
