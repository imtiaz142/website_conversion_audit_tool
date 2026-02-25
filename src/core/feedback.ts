// Feedback Engine per FR-12 through FR-15.
// Generates strengths, risks, and suggestions based on response scoring thresholds.

import { getAllQuestions } from '../config/questions.js';
import type { AuditResponse, FeedbackResult, StrengthItem, RiskItem, SuggestionItem } from '../types.js';

// FR-13: Strength if response >= 80% of max weighted value
// FR-14: Risk if response <= 40% of max weighted value
// FR-15: Suggestion if response < 60% of max weighted value

export function generateFeedback(responses: readonly AuditResponse[]): FeedbackResult {
  const responsesMap = new Map<string, AuditResponse>(
    responses.map(r => [r.questionId, r])
  );
  const questions = getAllQuestions();

  const strengths: StrengthItem[] = [];
  const risks: RiskItem[] = [];
  const suggestions: SuggestionItem[] = [];

  for (const question of questions) {
    const response = responsesMap.get(question.id);
    if (!response) continue;

    const maxOptionValue = Math.max(...question.options.map(o => o.value));
    const maxWeightedValue = maxOptionValue * question.weight;
    const actualWeightedValue = response.selectedValue * question.weight;
    const percentage = maxWeightedValue > 0 ? actualWeightedValue / maxWeightedValue : 0;

    // FR-13: Strength threshold >= 80%
    if (percentage >= 0.8) {
      strengths.push({
        questionId: question.id,
        category: question.category,
        text: question.feedback.strength,
      });
    }

    // FR-14: Risk threshold <= 40%
    if (percentage <= 0.4) {
      risks.push({
        questionId: question.id,
        category: question.category,
        text: question.feedback.risk,
      });
    }

    // FR-15: Suggestion threshold < 60%
    if (percentage < 0.6) {
      suggestions.push({
        questionId: question.id,
        category: question.category,
        issue: question.feedback.suggestion.issue,
        action: question.feedback.suggestion.action,
      });
    }
  }

  return { strengths, risks, suggestions };
}
