// Main application entry point.
// Orchestrates UI, state, persistence, scoring, feedback, and export.

import { CATEGORIES, getAllQuestions, getTotalQuestionCount, APP_VERSION } from './config/questions.js';
import { AuditStateMachine, AuditState } from './core/state.js';
import { computeScores, computeInputHash } from './core/scoring.js';
import { generateFeedback } from './core/feedback.js';
import { logger } from './core/logger.js';
import { saveDraft, loadDraft, deleteDraft, isLocalStorageAvailable } from './persistence/storage.js';
import { exportJSON } from './export/json-export.js';
import { exportPDF } from './export/pdf-export.js';
import type { AuditResponse, AuditResult, AuditDraft, Question, StrengthItem, RiskItem, SuggestionItem, DraftLoadResult } from './types.js';

// --- App state ---
const stateMachine = new AuditStateMachine();
let responses: AuditResponse[] = [];
let websiteUrl = '';
let currentCategoryIndex = 0;
let auditResult: AuditResult | null = null;
let auditStartTime: number | null = null;
let submitInProgress = false;
let storageAvailable = true;

const app = document.getElementById('app')!;

// --- Notification System ---
function showNotification(message: string, type: 'warning' | 'error' = 'warning'): void {
  const area = document.getElementById('notification-area');
  if (!area) return;
  const el = document.createElement('div');
  el.className = `notification ${type === 'error' ? 'notification--error' : ''}`;
  el.setAttribute('role', 'alert');
  el.textContent = message;
  area.appendChild(el);
  setTimeout(() => el.remove(), 8000);
}

// --- History Management (EC-04) ---
interface HistoryState {
  screen: string;
  categoryIndex: number | null;
}

function pushHistoryState(screen: string, categoryIndex: number | null): void {
  const state: HistoryState = { screen, categoryIndex };
  history.pushState(state, '', '');
}

function replaceHistoryState(screen: string, categoryIndex: number | null): void {
  const state: HistoryState = { screen, categoryIndex };
  history.replaceState(state, '', '');
}

window.addEventListener('popstate', (e: PopStateEvent) => {
  const state = e.state as HistoryState | null;
  if (!state) return;
  const { screen, categoryIndex } = state;
  if (screen === 'wizard' && stateMachine.state === AuditState.IN_PROGRESS) {
    if (categoryIndex !== null && categoryIndex >= 0 && categoryIndex < CATEGORIES.length) {
      currentCategoryIndex = categoryIndex;
      renderWizard();
    }
  }
});

// --- Type guard for draft ---
function isDraft(draft: DraftLoadResult): draft is AuditDraft {
  return draft !== null && 'savedAt' in draft;
}

function isVersionMismatch(draft: DraftLoadResult): draft is { versionMismatch: true } {
  return draft !== null && 'versionMismatch' in draft;
}

// --- Rendering ---
function renderWelcome(draft: DraftLoadResult = null): void {
  let draftHtml = '';
  if (isDraft(draft)) {
    const savedDate = new Date(draft.savedAt).toLocaleString();
    draftHtml = `
      <div class="draft-prompt" role="dialog" aria-label="Resume draft">
        <h3>Unfinished Audit Found</h3>
        <p>You have an unfinished audit from ${savedDate}. Would you like to resume or start fresh?</p>
        <div class="draft-prompt-actions">
          <button class="btn btn-primary" id="resume-btn">Resume</button>
          <button class="btn btn-secondary" id="fresh-btn">Start Fresh</button>
        </div>
      </div>`;
  }

  let versionMismatchHtml = '';
  if (isVersionMismatch(draft)) {
    versionMismatchHtml = `
      <div class="notification" role="alert" style="position:static; max-width:500px; margin: 0 auto 24px;">
        The audit has been updated since your last visit. Please start a new audit.
      </div>`;
  }

  app.innerHTML = `
    <div class="welcome">
      <h2>Conversion Audit</h2>
      <p>Evaluate how well your website is optimized for converting visitors into leads or customers. Answer questions across 5 key categories and receive instant, actionable feedback.</p>
      ${versionMismatchHtml}
      ${draftHtml}
      <div class="url-input-group">
        <label for="website-url">Website URL (optional)</label>
        <input type="text" id="website-url" placeholder="e.g., https://example.com" maxlength="2048" value="${escapeHtml(websiteUrl)}" />
      </div>
      <button class="btn btn-primary" id="start-btn">Start Audit</button>
    </div>`;

  document.getElementById('start-btn')!.addEventListener('click', startAudit);
  const urlInput = document.getElementById('website-url') as HTMLInputElement | null;
  urlInput?.addEventListener('input', () => {
    websiteUrl = urlInput.value;
  });

  if (isDraft(draft)) {
    document.getElementById('resume-btn')?.addEventListener('click', () => resumeDraft(draft));
    document.getElementById('fresh-btn')?.addEventListener('click', startFresh);
  }

  replaceHistoryState('welcome', null);
}

function startAudit(): void {
  const urlInput = document.getElementById('website-url') as HTMLInputElement | null;
  websiteUrl = urlInput?.value ?? websiteUrl;
  currentCategoryIndex = 0;
  responses = [];
  auditResult = null;
  auditStartTime = Date.now();
  stateMachine.reset();
  stateMachine.transition(AuditState.IN_PROGRESS);
  logger.auditStarted(getTotalQuestionCount());
  renderWizard();
  pushHistoryState('wizard', 0);
}

function resumeDraft(draft: AuditDraft): void {
  responses = [...draft.responses];
  websiteUrl = draft.websiteUrl ?? '';
  auditStartTime = Date.now();
  stateMachine.reset();
  stateMachine.transition(AuditState.IN_PROGRESS);
  logger.draftRestored(responses.length);

  // Navigate to the first category that has unanswered questions
  const answeredIds = new Set(responses.map(r => r.questionId));
  currentCategoryIndex = 0;
  for (let i = 0; i < CATEGORIES.length; i++) {
    const allAnswered = CATEGORIES[i].questions.every(q => answeredIds.has(q.id));
    if (!allAnswered) {
      currentCategoryIndex = i;
      break;
    }
    if (i === CATEGORIES.length - 1) {
      currentCategoryIndex = i;
    }
  }

  renderWizard();
  pushHistoryState('wizard', currentCategoryIndex);
}

function startFresh(): void {
  deleteDraft();
  responses = [];
  const urlInput = document.getElementById('website-url') as HTMLInputElement | null;
  websiteUrl = urlInput?.value ?? '';
  renderWelcome();
}

function renderWizard(): void {
  const category = CATEGORIES[currentCategoryIndex];
  const totalQuestions = getTotalQuestionCount();
  const answeredCount = responses.length;
  const progressPercent = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;
  const isLastCategory = currentCategoryIndex === CATEGORIES.length - 1;
  const answeredIds = new Set(responses.map(r => r.questionId));

  const stepsHtml = CATEGORIES.map((cat, i) => {
    let cls = 'progress-step';
    if (i === currentCategoryIndex) cls += ' progress-step--active';
    else if (i < currentCategoryIndex) {
      const allDone = cat.questions.every(q => answeredIds.has(q.id));
      if (allDone) cls += ' progress-step--completed';
    }
    return `<div class="${cls}" aria-label="${cat.name}${i === currentCategoryIndex ? ' (current)' : ''}">${cat.name}</div>`;
  }).join('');

  const questionsHtml = category.questions.map((q, idx) => {
    const response = responses.find(r => r.questionId === q.id);
    return renderQuestion(q, idx, response);
  }).join('');

  app.innerHTML = `
    <div class="progress-bar" role="navigation" aria-label="Audit progress">
      <div class="progress-steps">${stepsHtml}</div>
      <div class="progress-info">
        <span>Category ${currentCategoryIndex + 1} of ${CATEGORIES.length}</span>
        <span>${progressPercent}% complete (${answeredCount}/${totalQuestions} questions)</span>
      </div>
      <div class="progress-track" role="progressbar" aria-valuenow="${progressPercent}" aria-valuemin="0" aria-valuemax="100" aria-label="${progressPercent}% of questions answered">
        <div class="progress-fill" style="width: ${progressPercent}%"></div>
      </div>
    </div>
    <div class="category-screen">
      <div class="category-header">
        <h2>${escapeHtml(category.name)}</h2>
        <p>${escapeHtml(category.description)}</p>
      </div>
      <div class="questions-list">
        ${questionsHtml}
      </div>
      <div class="wizard-nav">
        <button class="btn btn-secondary" id="prev-btn" ${currentCategoryIndex === 0 ? 'disabled' : ''}>Back</button>
        ${isLastCategory
      ? `<button class="btn btn-primary" id="submit-btn">Submit Audit</button>`
      : `<button class="btn btn-primary" id="next-btn">Next</button>`
    }
      </div>
    </div>`;

  category.questions.forEach((q, idx) => {
    const inputs = document.querySelectorAll<HTMLInputElement>(`input[name="q-${q.id}"]`);
    inputs.forEach(input => {
      input.addEventListener('change', () => handleAnswer(q, idx, Number(input.value)));
    });
  });

  document.getElementById('prev-btn')?.addEventListener('click', goBack);
  document.getElementById('next-btn')?.addEventListener('click', goNext);
  document.getElementById('submit-btn')?.addEventListener('click', submitAudit);
}

function renderQuestion(question: Question, index: number, response: AuditResponse | undefined): string {
  const inputName = `q-${question.id}`;
  const isRating = question.inputType === 'rating';

  const optionsHtml = question.options.map(opt => {
    const checked = response && response.selectedValue === opt.value ? 'checked' : '';
    const selectedClass = checked ? 'option-label--selected' : '';
    return `
      <label class="option-label ${selectedClass}">
        <input type="radio" name="${inputName}" value="${opt.value}" ${checked} />
        <span>${escapeHtml(opt.label)}</span>
      </label>`;
  }).join('');

  return `
    <div class="question" data-question-id="${question.id}">
      <p class="question-text" id="q-label-${question.id}">${index + 1}. ${escapeHtml(question.text)}</p>
      ${question.helpText ? `<p class="question-help">${escapeHtml(question.helpText)}</p>` : ''}
      <fieldset aria-labelledby="q-label-${question.id}" style="border:none;padding:0;margin:0;">
        <legend class="sr-only">${escapeHtml(question.text)}</legend>
        <div class="options-group ${isRating ? 'options-group--rating' : ''}" role="radiogroup">
          ${optionsHtml}
        </div>
      </fieldset>
    </div>`;
}

function handleAnswer(question: Question, questionIndex: number, value: number): void {
  const existing = responses.findIndex(r => r.questionId === question.id);
  const responseObj: AuditResponse = {
    questionId: question.id,
    selectedValue: value,
    answeredAt: new Date().toISOString(),
  };

  if (existing >= 0) {
    responses[existing] = responseObj;
  } else {
    responses.push(responseObj);
  }

  const categoryName = CATEGORIES.find(c => c.id === question.category)?.name ?? question.category;
  logger.questionAnswered(categoryName, questionIndex);

  // FR-18: Autosave
  const result = saveDraft(responses, websiteUrl);
  if (!result.success) {
    if (result.error === 'unavailable' && storageAvailable) {
      storageAvailable = false;
      showNotification('Auto-save is unavailable. Your progress will not be saved if you leave this page.');
    } else if (result.error === 'quota_exceeded') {
      showNotification('Auto-save failed: storage is full. Your progress will not be saved if you leave this page.');
    }
  }

  // Update the selected styling
  const questionEl = document.querySelector(`[data-question-id="${question.id}"]`);
  if (questionEl) {
    questionEl.classList.remove('question--unanswered');
    questionEl.querySelectorAll('.option-label').forEach(label => {
      const input = label.querySelector('input') as HTMLInputElement | null;
      if (input) {
        label.classList.toggle('option-label--selected', input.checked);
      }
    });
  }

  updateProgressDisplay();
}

function updateProgressDisplay(): void {
  const totalQuestions = getTotalQuestionCount();
  const answeredCount = responses.length;
  const progressPercent = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  const fill = document.querySelector('.progress-fill') as HTMLElement | null;
  if (fill) fill.style.width = `${progressPercent}%`;

  const track = document.querySelector('.progress-track');
  if (track) {
    track.setAttribute('aria-valuenow', String(progressPercent));
    track.setAttribute('aria-label', `${progressPercent}% of questions answered`);
  }

  const info = document.querySelector('.progress-info');
  if (info) {
    info.innerHTML = `
      <span>Category ${currentCategoryIndex + 1} of ${CATEGORIES.length}</span>
      <span>${progressPercent}% complete (${answeredCount}/${totalQuestions} questions)</span>`;
  }
}

function goBack(): void {
  if (currentCategoryIndex > 0) {
    currentCategoryIndex--;
    renderWizard();
    pushHistoryState('wizard', currentCategoryIndex);
    window.scrollTo(0, 0);
  }
}

function goNext(): void {
  // AC-06: Validate current category
  const category = CATEGORIES[currentCategoryIndex];
  const answeredIds = new Set(responses.map(r => r.questionId));
  const unanswered = category.questions.filter(q => !answeredIds.has(q.id));

  if (unanswered.length > 0) {
    highlightUnanswered(unanswered);
    return;
  }

  currentCategoryIndex++;
  renderWizard();
  pushHistoryState('wizard', currentCategoryIndex);
  window.scrollTo(0, 0);
}

function highlightUnanswered(unansweredQuestions: readonly Question[]): void {
  unansweredQuestions.forEach(q => {
    const el = document.querySelector(`[data-question-id="${q.id}"]`);
    if (el) {
      el.classList.add('question--unanswered');
    }
  });
  const first = document.querySelector('.question--unanswered');
  if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function submitAudit(): void {
  // EC-06: Prevent double submit
  if (submitInProgress) return;

  // EC-05: Check all questions answered across all categories
  const allQuestions = getAllQuestions();
  const answeredIds = new Set(responses.map(r => r.questionId));
  const unansweredByCategory: Record<string, number> = {};

  for (const q of allQuestions) {
    if (!answeredIds.has(q.id)) {
      const catName = CATEGORIES.find(c => c.id === q.category)?.name ?? q.category;
      unansweredByCategory[catName] = (unansweredByCategory[catName] ?? 0) + 1;
    }
  }

  const totalUnanswered = Object.values(unansweredByCategory).reduce((a, b) => a + b, 0);
  if (totalUnanswered > 0) {
    const categoryNames = Object.keys(unansweredByCategory).join(', ');
    showNotification(`You have ${totalUnanswered} unanswered questions in ${categoryNames}. Please complete all questions before submitting.`, 'error');

    const currentCat = CATEGORIES[currentCategoryIndex];
    const unansweredCurrent = currentCat.questions.filter(q => !answeredIds.has(q.id));
    if (unansweredCurrent.length > 0) highlightUnanswered(unansweredCurrent);
    return;
  }

  submitInProgress = true;
  const submitBtn = document.getElementById('submit-btn') as HTMLButtonElement | null;
  if (submitBtn) submitBtn.disabled = true;

  try {
    const inputHash = computeInputHash(responses);
    logger.scoringEngineInvoked(inputHash);

    const scores = computeScores(responses);
    const feedback = generateFeedback(responses);

    auditResult = {
      version: APP_VERSION,
      websiteUrl: websiteUrl || null,
      completedAt: new Date().toISOString(),
      totalScore: scores.totalScore,
      tier: scores.tier,
      tierLabel: scores.tierLabel,
      categoryScores: scores.categoryScores,
      strengths: feedback.strengths,
      risks: feedback.risks,
      suggestions: feedback.suggestions,
      responses: responses.map(r => ({ ...r })),
    };

    const catScoresLog = scores.categoryScores.map(cs => ({
      categoryId: cs.categoryId,
      score: cs.score,
    }));
    logger.auditSubmitted(scores.totalScore, catScoresLog);

    stateMachine.transition(AuditState.COMPLETED);
    renderResults();
    replaceHistoryState('results', null);
  } catch {
    // EC-06: Re-enable on error
    submitInProgress = false;
    if (submitBtn) submitBtn.disabled = false;
    showNotification('An error occurred while computing your results. Please try again.', 'error');
  }
}

function renderResults(): void {
  if (!auditResult) return;
  const { totalScore, tier, tierLabel, categoryScores, strengths, risks, suggestions } = auditResult;

  const tierColorMap: Record<string, string> = {
    critical: 'var(--color-tier-critical)',
    poor: 'var(--color-tier-poor)',
    fair: 'var(--color-tier-fair)',
    good: 'var(--color-tier-good)',
  };
  const tierColor = tierColorMap[tier];

  const categoryBarsHtml = categoryScores.map(cs => {
    const barColor = cs.score >= 80 ? 'var(--color-tier-good)'
      : cs.score >= 60 ? 'var(--color-tier-fair)'
        : cs.score >= 40 ? 'var(--color-tier-poor)'
          : 'var(--color-tier-critical)';
    return `
      <div class="category-bar">
        <div class="category-bar-label">
          <span>${escapeHtml(cs.categoryName)}</span>
          <span>${cs.score}/100</span>
        </div>
        <div class="category-bar-track" role="meter" aria-valuenow="${cs.score}" aria-valuemin="0" aria-valuemax="100" aria-label="${cs.categoryName}: ${cs.score} out of 100">
          <div class="category-bar-fill" style="width:${cs.score}%; background:${barColor}"></div>
        </div>
      </div>`;
  }).join('');

  const strengthsHtml = renderFeedbackItems(strengths, 'strength');
  const risksHtml = renderFeedbackItems(risks, 'risk');
  const suggestionsHtml = renderSuggestionItems(suggestions);

  app.innerHTML = `
    <div class="results">
      <div class="score-hero">
        <div class="score-number" style="color:${tierColor}" aria-label="Total score: ${totalScore} out of 100">${totalScore}</div>
        <div class="score-gauge" aria-hidden="true">
          <div class="score-gauge-fill" style="width:${totalScore}%; background:${tierColor}"></div>
        </div>
        <div class="score-gauge-text">Score: ${totalScore} out of 100</div>
        <div class="tier-label" data-tier="${tier}">${escapeHtml(tierLabel)}</div>
      </div>

      <div class="category-scores">
        <h3>Category Breakdown</h3>
        ${categoryBarsHtml}
      </div>

      <div class="feedback-section">
        <button class="feedback-header" aria-expanded="true" aria-controls="strengths-body" id="strengths-toggle">
          <span>Strengths (${strengths.length})</span>
          <span class="toggle-icon" aria-hidden="true">&#9660;</span>
        </button>
        <div class="feedback-body" id="strengths-body">
          ${strengthsHtml}
        </div>
      </div>

      <div class="feedback-section">
        <button class="feedback-header" aria-expanded="true" aria-controls="risks-body" id="risks-toggle">
          <span>Risks (${risks.length})</span>
          <span class="toggle-icon" aria-hidden="true">&#9660;</span>
        </button>
        <div class="feedback-body" id="risks-body">
          ${risksHtml}
        </div>
      </div>

      <div class="feedback-section">
        <button class="feedback-header" aria-expanded="true" aria-controls="suggestions-body" id="suggestions-toggle">
          <span>Suggestions (${suggestions.length})</span>
          <span class="toggle-icon" aria-hidden="true">&#9660;</span>
        </button>
        <div class="feedback-body" id="suggestions-body">
          ${suggestionsHtml}
        </div>
      </div>

      <div class="results-actions">
        <button class="btn btn-primary" id="export-json-btn">Export as JSON</button>
        <button class="btn btn-primary" id="export-pdf-btn">Export as PDF</button>
        <button class="btn btn-danger" id="new-audit-btn">Start New Audit</button>
      </div>
    </div>`;

  (['strengths', 'risks', 'suggestions'] as const).forEach(section => {
    const toggle = document.getElementById(`${section}-toggle`);
    const body = document.getElementById(`${section}-body`);
    if (toggle && body) {
      toggle.addEventListener('click', () => {
        const expanded = toggle.getAttribute('aria-expanded') === 'true';
        toggle.setAttribute('aria-expanded', String(!expanded));
        body.hidden = expanded;
      });
    }
  });

  document.getElementById('export-json-btn')?.addEventListener('click', () => {
    if (!auditResult) return;
    const result = exportJSON(auditResult);
    if (!result.success) {
      showNotification('Download failed. Please check your browser\'s download settings and try again.', 'error');
    }
  });

  document.getElementById('export-pdf-btn')?.addEventListener('click', () => {
    if (!auditResult) return;
    const result = exportPDF(auditResult);
    if (!result.success) {
      showNotification('PDF export failed. Try exporting as JSON instead, or refresh the page and try again.', 'error');
    }
  });

  document.getElementById('new-audit-btn')?.addEventListener('click', showNewAuditDialog);
}

function renderFeedbackItems(items: readonly (StrengthItem | RiskItem)[], type: 'strength' | 'risk'): string {
  if (items.length === 0) {
    if (type === 'risk') return '<p class="feedback-empty">No risks identified.</p>';
    return '<p class="feedback-empty">None.</p>';
  }

  return items.map(item => {
    const catName = CATEGORIES.find(c => c.id === item.category)?.name ?? item.category;
    return `
      <div class="feedback-item">
        <div class="feedback-item-category">${escapeHtml(catName)}</div>
        <p class="feedback-item-text">${escapeHtml(item.text)}</p>
      </div>`;
  }).join('');
}

function renderSuggestionItems(items: readonly SuggestionItem[]): string {
  if (items.length === 0) {
    return '<p class="feedback-empty">No suggestions — great job!</p>';
  }

  return items.map(item => {
    const catName = CATEGORIES.find(c => c.id === item.category)?.name ?? item.category;
    return `
      <div class="feedback-item">
        <div class="feedback-item-category">${escapeHtml(catName)}</div>
        <p class="feedback-suggestion-issue">${escapeHtml(item.issue)}</p>
        <p class="feedback-suggestion-action">${escapeHtml(item.action)}</p>
      </div>`;
  }).join('');
}

function showNewAuditDialog(): void {
  const overlay = document.createElement('div');
  overlay.className = 'dialog-overlay';
  overlay.innerHTML = `
    <div class="dialog" role="alertdialog" aria-labelledby="dialog-title" aria-describedby="dialog-desc">
      <h3 id="dialog-title">Start New Audit</h3>
      <p id="dialog-desc">Starting a new audit will clear your current results. Continue?</p>
      <div class="dialog-actions">
        <button class="btn btn-secondary" id="dialog-cancel">Cancel</button>
        <button class="btn btn-danger" id="dialog-confirm">Yes, Start New</button>
      </div>
    </div>`;

  document.body.appendChild(overlay);

  const cancelBtn = document.getElementById('dialog-cancel')!;
  const confirmBtn = document.getElementById('dialog-confirm')!;

  cancelBtn.addEventListener('click', () => overlay.remove());
  confirmBtn.addEventListener('click', () => {
    overlay.remove();
    stateMachine.transition(AuditState.NOT_STARTED);
    deleteDraft();
    responses = [];
    websiteUrl = '';
    auditResult = null;
    submitInProgress = false;
    storageAvailable = isLocalStorageAvailable();
    renderWelcome();
    window.scrollTo(0, 0);
  });

  cancelBtn.focus();

  overlay.addEventListener('click', (e: MouseEvent) => {
    if (e.target === overlay) overlay.remove();
  });

  const handleEsc = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      overlay.remove();
      document.removeEventListener('keydown', handleEsc);
    }
  };
  document.addEventListener('keydown', handleEsc);
}

// --- Utility ---
function escapeHtml(str: string | null): string {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// --- Init ---
function init(): void {
  storageAvailable = isLocalStorageAvailable();
  if (!storageAvailable) {
    showNotification('Auto-save is unavailable. Your progress will not be saved if you leave this page.');
  }

  const draft = loadDraft();
  renderWelcome(draft);
}

init();

export {
  stateMachine,
  responses,
  startAudit,
  submitAudit,
  showNotification,
  renderWelcome,
  renderWizard,
  renderResults,
  goNext,
  goBack,
  handleAnswer,
  escapeHtml,
  init,
};
