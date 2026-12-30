import type { Milestone, Project } from '../types/models';

export interface MilestoneMatch {
  project: Project;
  milestone: Milestone;
  matchedTags: string[];
  score: number;
}

/**
 * Bi-directional Project-to-Task matcher:
 * Scores overlap between quest title/tags and open project milestone skillTags.
 */
export function findBestMilestoneMatch(
  title: string,
  tags: string[],
  projects: Project[],
  milestones: Milestone[]
): MilestoneMatch | null {
  const tokens = new Set<string>(
    [...tags, ...title.split(/[^a-zA-Z0-9+#]+/)]
      .map((t) => t.toLowerCase().trim())
      .filter((t) => t.length >= 2)
  );

  let best: MilestoneMatch | null = null;

  for (const milestone of milestones) {
    if (milestone.progressPct >= 100) continue;
    const project = projects.find((p) => p.id === milestone.projectId && p.status === 'ACTIVE');
    if (!project) continue;

    const allProjectTags = Array.from(
      new Set([...milestone.skillTags, ...project.skillTags].map((t) => t.toLowerCase()))
    );
    const matchedTags = allProjectTags.filter((tag) => {
      if (tokens.has(tag)) return true;
      for (const tok of tokens) {
        if (tok.includes(tag) || tag.includes(tok)) {
          if (Math.min(tok.length, tag.length) >= 3) return true;
        }
      }
      return false;
    });

    if (matchedTags.length === 0) continue;
    const milestoneTagBoost = milestone.skillTags.filter((t) => matchedTags.includes(t.toLowerCase())).length;
    const score = matchedTags.length + milestoneTagBoost * 0.5;

    if (!best || score > best.score) {
      best = { project, milestone, matchedTags, score };
    }
  }

  return best;
}

export function buildMicroDeliverable(projectTitle: string, milestoneTitle: string, matchedTags: string[]): string {
  const tagHint = matchedTags.slice(0, 2).join(', ');
  return `15m Forge Link [${projectTitle}]: Apply ${tagHint || 'this concept'} to "${milestoneTitle}".`;
}
