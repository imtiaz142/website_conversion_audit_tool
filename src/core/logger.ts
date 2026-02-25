// Structured logging per Observability Requirements.
// Logs structured JSON to browser console in development mode.
// PII (actual responses, free-text) must NEVER appear in logs.

import type { CategoryScore } from '../types.js';

interface LogEntry {
  timestamp: string;
  event: string;
  [key: string]: unknown;
}

const isDev: boolean = (() => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const g = globalThis as any;
    return !g.process?.env?.NODE_ENV || g.process.env.NODE_ENV !== 'production';
  } catch {
    return true;
  }
})();

function emitLog(level: 'info' | 'warn' | 'error', event: string, data: Record<string, unknown>): void {
  if (!isDev) return;
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    event,
    ...data,
  };
  console[level](JSON.stringify(entry));
}

function emitEvent(eventName: string, data: Record<string, unknown> = {}): void {
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    event: eventName,
    ...data,
  };
  console.info(JSON.stringify(entry));
}

export const logger = {
  auditStarted(questionCount: number): void {
    emitLog('info', 'audit.session_started', { questionCount });
    emitEvent('audit.started', { questionCount });
  },

  draftRestored(questionsAnswered: number): void {
    emitLog('info', 'audit.draft_restored', { questionsAnswered });
    emitEvent('audit.draft_restored', { questionsAnswered });
  },

  draftSaved(questionsAnswered: number): void {
    emitLog('info', 'audit.draft_saved', { questionsAnswered });
  },

  draftSaveFailed(errorMessage: string): void {
    emitLog('warn', 'audit.draft_save_failed', { error: errorMessage });
  },

  auditSubmitted(totalScore: number, categoryScores: readonly Pick<CategoryScore, 'categoryId' | 'score'>[]): void {
    emitLog('info', 'audit.submitted', { totalScore, categoryScores });
    emitEvent('audit.completed', { totalScore, categoryScores });
  },

  exportInitiated(format: 'PDF' | 'JSON'): void {
    emitLog('info', 'audit.export_initiated', { format });
    emitEvent('audit.export', { format });
  },

  exportFailed(format: 'PDF' | 'JSON', errorMessage: string): void {
    emitLog('error', 'audit.export_failed', { format, error: errorMessage });
  },

  scoringEngineInvoked(inputHash: string): void {
    emitLog('info', 'scoring.engine_invoked', { inputHash });
  },

  questionAnswered(categoryName: string, questionIndex: number): void {
    emitEvent('question.answered', { categoryName, questionIndex });
  },
} as const;
