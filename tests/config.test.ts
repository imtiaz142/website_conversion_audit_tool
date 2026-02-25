import { describe, it, expect } from 'vitest';
import { CATEGORIES, getAllQuestions, getTotalQuestionCount } from '../src/config/questions.js';

describe('Question Configuration', () => {
  it('has exactly 5 categories', () => {
    expect(CATEGORIES).toHaveLength(5);
    expect(CATEGORIES.map(c => c.id)).toEqual([
      'layout_design', 'cta', 'trust_signals', 'performance', 'user_flow',
    ]);
  });

  it('categories have correct names', () => {
    const names = CATEGORIES.map(c => c.name);
    expect(names).toContain('Layout & Design');
    expect(names).toContain('Call-to-Actions (CTAs)');
    expect(names).toContain('Trust Signals');
    expect(names).toContain('Loading Speed & Performance');
    expect(names).toContain('User Flow & Navigation');
  });

  it('each category has 4-8 questions', () => {
    for (const cat of CATEGORIES) {
      expect(cat.questions.length).toBeGreaterThanOrEqual(4);
      expect(cat.questions.length).toBeLessThanOrEqual(8);
    }
  });

  it('total questions between 20 and 40', () => {
    const total = getTotalQuestionCount();
    expect(total).toBeGreaterThanOrEqual(20);
    expect(total).toBeLessThanOrEqual(40);
  });

  it('all questions have valid input types', () => {
    for (const q of getAllQuestions()) {
      expect(['yes_no', 'rating', 'multiple_choice']).toContain(q.inputType);
    }
  });

  // Note: Display labels show "1-5" per FR-03 but score values are 0-4
  // so lowest possible total score is 0 (EC-10).
  // TODO: Spec update needed to clarify FR-03 vs EC-10 ambiguity.
  it('rating questions have 5 options with labels', () => {
    for (const q of getAllQuestions().filter(q => q.inputType === 'rating')) {
      expect(q.options).toHaveLength(5);
      expect(q.options[0].value).toBe(0);
      expect(q.options[4].value).toBe(4);
      for (const opt of q.options) {
        expect(opt.label).toBeTruthy();
      }
    }
  });

  it('multiple choice questions have 2-5 options', () => {
    for (const q of getAllQuestions().filter(q => q.inputType === 'multiple_choice')) {
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.options.length).toBeLessThanOrEqual(5);
    }
  });

  it('all questions have positive weight', () => {
    for (const q of getAllQuestions()) {
      expect(q.weight).toBeGreaterThan(0);
    }
  });

  it('all questions have correct maxValue', () => {
    for (const q of getAllQuestions()) {
      const maxOpt = Math.max(...q.options.map(o => o.value));
      expect(q.maxValue).toBe(maxOpt * q.weight);
    }
  });

  it('all questions have complete data model', () => {
    for (const q of getAllQuestions()) {
      expect(q.id).toBeTruthy();
      expect(q.category).toBeTruthy();
      expect(q.text).toBeTruthy();
      expect(q.inputType).toBeTruthy();
      expect(Array.isArray(q.options)).toBe(true);
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(typeof q.weight).toBe('number');
      expect(q.feedback).toBeTruthy();
      expect(q.feedback.strength).toBeTruthy();
      expect(q.feedback.risk).toBeTruthy();
      expect(q.feedback.suggestion).toBeTruthy();
      expect(q.feedback.suggestion.issue).toBeTruthy();
      expect(q.feedback.suggestion.action).toBeTruthy();
    }
  });

  it('category weights sum to 100', () => {
    const total = CATEGORIES.reduce((sum, c) => sum + c.weight, 0);
    expect(total).toBe(100);
  });

  it('default category weights match spec', () => {
    const weights: Record<string, number> = {};
    for (const c of CATEGORIES) weights[c.id] = c.weight;
    expect(weights.layout_design).toBe(20);
    expect(weights.cta).toBe(25);
    expect(weights.trust_signals).toBe(20);
    expect(weights.performance).toBe(15);
    expect(weights.user_flow).toBe(20);
  });

  it('all question IDs are unique', () => {
    const ids = getAllQuestions().map(q => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('question category matches parent category', () => {
    for (const cat of CATEGORIES) {
      for (const q of cat.questions) {
        expect(q.category).toBe(cat.id);
      }
    }
  });

  it('all option values are numbers >= 0', () => {
    for (const q of getAllQuestions()) {
      for (const opt of q.options) {
        expect(typeof opt.value).toBe('number');
        expect(opt.value).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
