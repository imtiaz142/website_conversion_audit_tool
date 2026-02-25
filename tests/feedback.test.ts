import { describe, it, expect } from 'vitest';
import { generateFeedback } from '../src/core/feedback.js';
import { getAllQuestions, CATEGORIES } from '../src/config/questions.js';
import type { AuditResponse, Question } from '../src/types.js';

function buildExactResponses(valuePicker: (q: Question) => number): AuditResponse[] {
  return getAllQuestions().map(q => ({
    questionId: q.id,
    selectedValue: valuePicker(q),
    answeredAt: new Date().toISOString(),
  }));
}

describe('Feedback Engine', () => {
  it('test_ac13_strength_threshold', () => {
    const q = getAllQuestions().find(q => q.inputType === 'rating')!;
    const maxVal = Math.max(...q.options.map(o => o.value));
    const responses: AuditResponse[] = [{
      questionId: q.id,
      selectedValue: maxVal,
      answeredAt: new Date().toISOString(),
    }];
    const feedback = generateFeedback(responses);
    expect(feedback.strengths.some(s => s.questionId === q.id)).toBe(true);
  });

  it('test_ac14_risk_and_suggestion_low_score', () => {
    const q = getAllQuestions().find(q => q.inputType === 'yes_no')!;
    const responses: AuditResponse[] = [{
      questionId: q.id,
      selectedValue: 0,
      answeredAt: new Date().toISOString(),
    }];
    const feedback = generateFeedback(responses);
    expect(feedback.risks.some(r => r.questionId === q.id)).toBe(true);
    expect(feedback.suggestions.some(s => s.questionId === q.id)).toBe(true);
  });

  it('test_ac15_suggestion_not_strength_mid_score', () => {
    const q = getAllQuestions().find(q => q.inputType === 'rating')!;
    // value 2 of max 4 → 50% → < 60% (suggestion), <= 40%? 2/4=50% > 40% so NOT risk
    // Actually 2/4 = 50% which is > 40%, so not a risk. And < 60%, so suggestion. And < 80%, so not strength.
    const responses: AuditResponse[] = [{
      questionId: q.id,
      selectedValue: 2,
      answeredAt: new Date().toISOString(),
    }];
    const feedback = generateFeedback(responses);
    expect(feedback.suggestions.some(s => s.questionId === q.id)).toBe(true);
    expect(feedback.strengths.some(s => s.questionId === q.id)).toBe(false);
  });

  it('test_ac16_suggestion_structure', () => {
    const responses = buildExactResponses(q => Math.min(...q.options.map(o => o.value)));
    const feedback = generateFeedback(responses);

    expect(feedback.suggestions.length).toBeGreaterThan(0);
    for (const s of feedback.suggestions) {
      expect(s.category).toBeTruthy();
      expect(s.issue).toBeTruthy();
      expect(s.action).toBeTruthy();
      expect(CATEGORIES.find(c => c.id === s.category)).toBeTruthy();
    }
  });

  it('test_ec10_all_risks_and_suggestions', () => {
    const responses = buildExactResponses(q => Math.min(...q.options.map(o => o.value)));
    const feedback = generateFeedback(responses);

    for (const q of getAllQuestions()) {
      const minVal = Math.min(...q.options.map(o => o.value));
      const maxVal = Math.max(...q.options.map(o => o.value));
      const pct = maxVal > 0 ? minVal / maxVal : 0;
      if (pct <= 0.4) {
        expect(feedback.risks.some(r => r.questionId === q.id)).toBe(true);
      }
      if (pct < 0.6) {
        expect(feedback.suggestions.some(s => s.questionId === q.id)).toBe(true);
      }
    }
  });

  it('test_ec11_all_strengths_no_risks', () => {
    const responses = buildExactResponses(q => Math.max(...q.options.map(o => o.value)));
    const feedback = generateFeedback(responses);

    for (const q of getAllQuestions()) {
      expect(feedback.strengths.some(s => s.questionId === q.id)).toBe(true);
    }
    expect(feedback.risks).toHaveLength(0);
    expect(feedback.suggestions).toHaveLength(0);
  });
});
