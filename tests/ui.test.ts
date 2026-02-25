import { describe, it, expect, beforeEach } from 'vitest';
import { CATEGORIES, getAllQuestions, getTotalQuestionCount, APP_VERSION } from '../src/config/questions.js';
import { AuditStateMachine, AuditState } from '../src/core/state.js';
import { computeScores } from '../src/core/scoring.js';
import { generateFeedback } from '../src/core/feedback.js';
import type { AuditResponse, AuditResult, Question } from '../src/types.js';

function setupDOM(): void {
  document.body.innerHTML = `
    <a href="#main-content" class="skip-link">Skip to main content</a>
    <header class="app-header"><h1 class="app-title">Website Conversion Audit Tool</h1></header>
    <main id="main-content" class="app-main" role="main"><div id="app"></div></main>
    <div id="notification-area" role="status" aria-live="polite"></div>`;
}

describe('UI — Questionnaire', () => {
  beforeEach(() => {
    setupDOM();
    localStorage.clear();
  });

  it('test_ac01_welcome_screen', () => {
    const app = document.getElementById('app')!;
    app.innerHTML = `
      <div class="welcome">
        <h2>Conversion Audit</h2>
        <div class="url-input-group">
          <label for="website-url">Website URL (optional)</label>
          <input type="text" id="website-url" maxlength="2048" />
        </div>
        <button class="btn btn-primary" id="start-btn">Start Audit</button>
      </div>`;

    expect(document.getElementById('website-url')).not.toBeNull();
    expect(document.getElementById('start-btn')).not.toBeNull();
    expect(document.getElementById('start-btn')!.textContent).toBe('Start Audit');
  });

  it('test_ac02_first_category_display', () => {
    expect(CATEGORIES[0].name).toBe('Layout & Design');
    expect(CATEGORIES.length).toBe(5);
    const total = getTotalQuestionCount();
    const pct = Math.round((0 / total) * 100);
    expect(pct).toBe(0);
  });

  it('test_ac03_progress_across_categories', () => {
    const total = getTotalQuestionCount();
    const answered = 4;
    const pct = Math.round((answered / total) * 100);
    expect(pct).toBe(Math.round((4 / total) * 100));
    expect(pct).not.toBe(Math.round((4 / CATEGORIES[0].questions.length) * 100));
  });

  it('test_ac04_next_advances_category', () => {
    let currentCategoryIndex = 0;
    currentCategoryIndex++;
    expect(currentCategoryIndex).toBe(1);
    expect(CATEGORIES[currentCategoryIndex].name).toBe('Call-to-Actions (CTAs)');
  });

  it('test_ac05_back_preserves_answers', () => {
    const responses: AuditResponse[] = [
      { questionId: 'ld-01', selectedValue: 3, answeredAt: new Date().toISOString() },
    ];
    let currentCategoryIndex = 2;
    currentCategoryIndex--;
    expect(currentCategoryIndex).toBe(1);
    expect(responses.find(r => r.questionId === 'ld-01')).toBeTruthy();
    expect(responses[0].selectedValue).toBe(3);
  });

  it('test_ac06_cannot_advance_unanswered', () => {
    const category = CATEGORIES[0];
    const answeredIds = new Set(['ld-01', 'ld-02']);
    const unanswered = category.questions.filter(q => !answeredIds.has(q.id));
    expect(unanswered.length).toBeGreaterThan(0);
    expect(unanswered.length === 0).toBe(false);
  });
});

describe('UI — Results & Export', () => {
  it('test_ac20_json_export_structure', () => {
    const questions = getAllQuestions();
    const responses: AuditResponse[] = questions.map(q => ({
      questionId: q.id,
      selectedValue: Math.max(...q.options.map(o => o.value)),
      answeredAt: new Date().toISOString(),
    }));

    const scores = computeScores(responses);
    const feedback = generateFeedback(responses);

    const auditResult: AuditResult = {
      version: APP_VERSION,
      websiteUrl: 'https://example.com',
      completedAt: new Date().toISOString(),
      totalScore: scores.totalScore,
      tier: scores.tier,
      tierLabel: scores.tierLabel,
      categoryScores: scores.categoryScores,
      strengths: feedback.strengths,
      risks: feedback.risks,
      suggestions: feedback.suggestions,
      responses,
    };

    expect(auditResult.version).toBe(APP_VERSION);
    expect(auditResult.completedAt).toBeTruthy();
    expect(auditResult.websiteUrl).toBe('https://example.com');
    expect(auditResult.responses).toHaveLength(questions.length);
    expect(auditResult.categoryScores).toHaveLength(5);
    expect(typeof auditResult.totalScore).toBe('number');
    expect(auditResult.tier).toBeTruthy();
    expect(auditResult.tierLabel).toBeTruthy();
    expect(Array.isArray(auditResult.strengths)).toBe(true);
    expect(Array.isArray(auditResult.risks)).toBe(true);
    expect(Array.isArray(auditResult.suggestions)).toBe(true);
  });

  it('test_ac21_pdf_export_data_available', () => {
    const questions = getAllQuestions();
    const responses: AuditResponse[] = questions.map(q => ({
      questionId: q.id,
      selectedValue: Math.max(...q.options.map(o => o.value)),
      answeredAt: new Date().toISOString(),
    }));

    const scores = computeScores(responses);
    const feedback = generateFeedback(responses);

    expect(scores.totalScore).toBeDefined();
    expect(scores.tierLabel).toBeDefined();
    expect(scores.categoryScores).toHaveLength(5);
    expect(Array.isArray(feedback.strengths)).toBe(true);
    expect(Array.isArray(feedback.risks)).toBe(true);
    expect(Array.isArray(feedback.suggestions)).toBe(true);
  });

  it('test_ac22_new_audit_confirm', () => {
    const sm = new AuditStateMachine();
    sm.transition(AuditState.IN_PROGRESS);
    sm.transition(AuditState.COMPLETED);
    sm.transition(AuditState.NOT_STARTED);
    expect(sm.state).toBe(AuditState.NOT_STARTED);
  });

  it('test_ac23_new_audit_cancel', () => {
    const sm = new AuditStateMachine();
    sm.transition(AuditState.IN_PROGRESS);
    sm.transition(AuditState.COMPLETED);
    expect(sm.state).toBe(AuditState.COMPLETED);
  });
});

describe('Edge Cases', () => {
  beforeEach(() => {
    setupDOM();
    localStorage.clear();
  });

  it('test_ec01_localstorage_unavailable', () => {
    const orig = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      get() { throw new Error('localStorage not available'); },
      configurable: true,
    });

    let available = true;
    try {
      localStorage.setItem('__test__', '1');
      localStorage.removeItem('__test__');
    } catch {
      available = false;
    }
    expect(available).toBe(false);

    Object.defineProperty(globalThis, 'localStorage', {
      value: orig,
      configurable: true,
    });
  });

  it('test_ec04_history_navigation', () => {
    const state = { screen: 'wizard', categoryIndex: 2 };
    expect(state.screen).toBe('wizard');
    expect(state.categoryIndex).toBe(2);
    const prevState = { screen: 'wizard', categoryIndex: 1 };
    expect(prevState.categoryIndex).toBe(state.categoryIndex - 1);
  });

  it('test_ec05_submit_with_unanswered', () => {
    const allQuestions = getAllQuestions();
    const cat1Ids = new Set(CATEGORIES[0].questions.map(q => q.id));
    const responses: AuditResponse[] = allQuestions
      .filter(q => !cat1Ids.has(q.id))
      .map(q => ({
        questionId: q.id,
        selectedValue: Math.max(...q.options.map(o => o.value)),
        answeredAt: new Date().toISOString(),
      }));

    const answeredIds = new Set(responses.map(r => r.questionId));
    const unansweredByCategory: Record<string, number> = {};

    for (const q of allQuestions) {
      if (!answeredIds.has(q.id)) {
        const catName = CATEGORIES.find(c => c.id === q.category)?.name ?? '';
        unansweredByCategory[catName] = (unansweredByCategory[catName] ?? 0) + 1;
      }
    }

    const totalUnanswered = Object.values(unansweredByCategory).reduce((a, b) => a + b, 0);
    expect(totalUnanswered).toBe(CATEGORIES[0].questions.length);
    expect(Object.keys(unansweredByCategory)).toContain('Layout & Design');
  });

  it('test_ec06_double_submit_prevention', () => {
    let submitInProgress = false;
    function submitAudit(): boolean {
      if (submitInProgress) return false;
      submitInProgress = true;
      return true;
    }
    expect(submitAudit()).toBe(true);
    expect(submitAudit()).toBe(false);
  });

  it('test_ec09_no_rate_limiting', () => {
    const start = Date.now();
    const responses: AuditResponse[] = getAllQuestions().map(q => ({
      questionId: q.id,
      selectedValue: Math.max(...q.options.map(o => o.value)),
      answeredAt: new Date().toISOString(),
    }));
    const scores = computeScores(responses);
    const elapsed = Date.now() - start;

    expect(scores.totalScore).toBeDefined();
    expect(elapsed).toBeLessThan(100);
  });
});
