// Scoring Engine per FR-08 through FR-11.
// Deterministic: identical inputs always produce identical outputs.

import { CATEGORIES } from '../config/questions.js';
import type { AuditResponse, Category, ScoringResult, CategoryScore, TierClassification, Tier } from '../types.js';

// Simple hash for reproducibility verification (FR-11, Observability).
// Does NOT include actual response values in logs — only a hash.
export function computeInputHash(responses: readonly AuditResponse[]): string {
  const sorted = [...responses].sort((a, b) => a.questionId.localeCompare(b.questionId));
  const str = sorted.map(r => `${r.questionId}:${r.selectedValue}`).join('|');
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const chr = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + chr;
    hash |= 0;
  }
  return hash.toString(16);
}

// FR-08: per-category score = (sum of weighted response values / max possible) * 100
function computeCategoryScore(category: Category, responsesMap: Map<string, AuditResponse>): CategoryScore {
  let rawScore = 0;
  let maxPossible = 0;

  for (const question of category.questions) {
    const maxOptionValue = Math.max(...question.options.map(o => o.value));
    maxPossible += maxOptionValue * question.weight;

    const response = responsesMap.get(question.id);
    if (response !== undefined) {
      rawScore += response.selectedValue * question.weight;
    }
  }

  const score = maxPossible > 0 ? Math.round((rawScore / maxPossible) * 100) : 0;

  return {
    categoryId: category.id,
    categoryName: category.name,
    score,
    maxPossible,
    rawScore,
  };
}

// FR-09: total score = weighted average of category scores
// FR-10: tier classification
export function computeScores(responses: readonly AuditResponse[]): ScoringResult {
  const responsesMap = new Map<string, AuditResponse>(
    responses.map(r => [r.questionId, r])
  );

  const categoryScores: CategoryScore[] = CATEGORIES.map(cat =>
    computeCategoryScore(cat, responsesMap)
  );

  // FR-09: weighted average
  let totalScore = 0;
  for (let i = 0; i < CATEGORIES.length; i++) {
    totalScore += categoryScores[i].score * (CATEGORIES[i].weight / 100);
  }
  totalScore = Math.round(totalScore);

  // FR-10: tier classification
  const { tier, tierLabel } = classifyTier(totalScore);

  return {
    totalScore,
    tier,
    tierLabel,
    categoryScores,
  };
}

export function classifyTier(score: number): TierClassification {
  let tier: Tier;
  let tierLabel: string;

  if (score <= 39) {
    tier = 'critical';
    tierLabel = 'Needs Immediate Attention';
  } else if (score <= 59) {
    tier = 'poor';
    tierLabel = 'Significant Improvements Needed';
  } else if (score <= 79) {
    tier = 'fair';
    tierLabel = 'On the Right Track';
  } else {
    tier = 'good';
    tierLabel = 'Well Optimized';
  }

  return { tier, tierLabel };
}
