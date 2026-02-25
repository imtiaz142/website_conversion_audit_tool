import { describe, it, expect } from 'vitest';
import { computeScores, classifyTier, computeInputHash } from '../src/core/scoring.js';
import { CATEGORIES, getAllQuestions } from '../src/config/questions.js';
import type { AuditResponse, Question } from '../src/types.js';

function buildAllResponses(fraction: number): AuditResponse[] {
  return getAllQuestions().map(q => {
    const maxVal = Math.max(...q.options.map(o => o.value));
    const minVal = Math.min(...q.options.map(o => o.value));
    const targetVal = Math.round(minVal + fraction * (maxVal - minVal));
    const closest = q.options.reduce((best, opt) =>
      Math.abs(opt.value - targetVal) < Math.abs(best.value - targetVal) ? opt : best
    );
    return {
      questionId: q.id,
      selectedValue: closest.value,
      answeredAt: new Date().toISOString(),
    };
  });
}

function buildExactResponses(valuePicker: (q: Question) => number): AuditResponse[] {
  return getAllQuestions().map(q => ({
    questionId: q.id,
    selectedValue: valuePicker(q),
    answeredAt: new Date().toISOString(),
  }));
}

describe('Scoring Engine', () => {
  it('test_ac07_compute_scores_on_submit', () => {
    const responses = buildAllResponses(0.5);
    const result = computeScores(responses);

    expect(result.totalScore).toBeGreaterThanOrEqual(0);
    expect(result.totalScore).toBeLessThanOrEqual(100);
    expect(result.categoryScores).toHaveLength(5);
    result.categoryScores.forEach(cs => {
      expect(cs.score).toBeGreaterThanOrEqual(0);
      expect(cs.score).toBeLessThanOrEqual(100);
      expect(cs.categoryId).toBeTruthy();
      expect(cs.categoryName).toBeTruthy();
    });
    expect(result.tier).toBeTruthy();
    expect(result.tierLabel).toBeTruthy();
  });

  it('test_ac08_deterministic_scoring', () => {
    const responses = buildAllResponses(0.7);
    const result1 = computeScores(responses);
    const result2 = computeScores(responses);

    expect(result1.totalScore).toBe(result2.totalScore);
    expect(result1.tier).toBe(result2.tier);
    expect(result1.tierLabel).toBe(result2.tierLabel);
    result1.categoryScores.forEach((cs, i) => {
      expect(cs.score).toBe(result2.categoryScores[i].score);
    });
  });

  it('test_ac09_tier_critical', () => {
    expect(classifyTier(35).tierLabel).toBe('Needs Immediate Attention');
    expect(classifyTier(35).tier).toBe('critical');
  });

  it('test_ac10_tier_poor', () => {
    expect(classifyTier(55).tierLabel).toBe('Significant Improvements Needed');
    expect(classifyTier(55).tier).toBe('poor');
  });

  it('test_ac11_tier_fair', () => {
    expect(classifyTier(72).tierLabel).toBe('On the Right Track');
    expect(classifyTier(72).tier).toBe('fair');
  });

  it('test_ac12_tier_good', () => {
    expect(classifyTier(88).tierLabel).toBe('Well Optimized');
    expect(classifyTier(88).tier).toBe('good');
  });

  it('classifyTier handles boundary values', () => {
    expect(classifyTier(0).tier).toBe('critical');
    expect(classifyTier(39).tier).toBe('critical');
    expect(classifyTier(40).tier).toBe('poor');
    expect(classifyTier(59).tier).toBe('poor');
    expect(classifyTier(60).tier).toBe('fair');
    expect(classifyTier(79).tier).toBe('fair');
    expect(classifyTier(80).tier).toBe('good');
    expect(classifyTier(100).tier).toBe('good');
  });

  it('computes per-category score correctly', () => {
    const responses = buildExactResponses(q => Math.max(...q.options.map(o => o.value)));
    const result = computeScores(responses);
    result.categoryScores.forEach(cs => {
      expect(cs.score).toBe(100);
    });
  });

  it('total score is weighted average of category scores', () => {
    const responses = buildExactResponses(q => Math.max(...q.options.map(o => o.value)));
    const result = computeScores(responses);
    expect(result.totalScore).toBe(100);
  });

  it('computeInputHash is deterministic', () => {
    const responses = buildAllResponses(0.5);
    expect(computeInputHash(responses)).toBe(computeInputHash(responses));
  });

  it('computeInputHash differs for different inputs', () => {
    const r1 = buildAllResponses(0.5);
    const r2 = buildAllResponses(1.0);
    expect(computeInputHash(r1)).not.toBe(computeInputHash(r2));
  });

  it('test_ec10_zero_score', () => {
    const responses = buildExactResponses(q => Math.min(...q.options.map(o => o.value)));
    const result = computeScores(responses);
    expect(result.totalScore).toBe(0);
    expect(result.tier).toBe('critical');
    expect(result.tierLabel).toBe('Needs Immediate Attention');
  });

  it('test_ec11_perfect_score', () => {
    const responses = buildExactResponses(q => Math.max(...q.options.map(o => o.value)));
    const result = computeScores(responses);
    expect(result.totalScore).toBe(100);
    expect(result.tier).toBe('good');
    expect(result.tierLabel).toBe('Well Optimized');
  });
});
