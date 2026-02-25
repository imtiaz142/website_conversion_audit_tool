// localStorage persistence per FR-18, FR-19, EC-01, EC-02, EC-03, EC-08.

import { APP_VERSION } from '../config/questions.js';
import { logger } from '../core/logger.js';
import type { AuditResponse, AuditDraft, DraftSaveResult, DraftLoadResult } from '../types.js';

const STORAGE_KEY = 'website_conversion_audit_draft';

export function isLocalStorageAvailable(): boolean {
  try {
    const testKey = '__storage_test__';
    localStorage.setItem(testKey, '1');
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

// FR-18: Autosave draft on every question answer
export function saveDraft(responses: readonly AuditResponse[], websiteUrl: string | null = null): DraftSaveResult {
  if (!isLocalStorageAvailable()) {
    logger.draftSaveFailed('localStorage unavailable');
    return { success: false, error: 'unavailable' };
  }

  const draft: AuditDraft = {
    version: APP_VERSION,
    websiteUrl,
    savedAt: new Date().toISOString(),
    responses,
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    logger.draftSaved(responses.length);
    return { success: true };
  } catch (err: unknown) {
    // EC-02: QuotaExceededError
    const error = err instanceof Error ? err : new Error(String(err));
    const errorMsg = error.name === 'QuotaExceededError'
      ? 'Storage quota exceeded'
      : error.message;
    logger.draftSaveFailed(errorMsg);
    return {
      success: false,
      error: error.name === 'QuotaExceededError' ? 'quota_exceeded' : 'unknown',
    };
  }
}

// FR-19: Load draft on page load
export function loadDraft(): DraftLoadResult {
  if (!isLocalStorageAvailable()) {
    return null;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const draft: unknown = JSON.parse(raw);

    // EC-03: Validate draft schema
    if (!draft || typeof draft !== 'object') {
      deleteDraft();
      return null;
    }

    const d = draft as Record<string, unknown>;

    // EC-08: Version mismatch check
    if (d.version !== APP_VERSION) {
      deleteDraft();
      return { versionMismatch: true };
    }

    // Validate required fields
    if (!d.savedAt || !Array.isArray(d.responses)) {
      deleteDraft();
      return null;
    }

    // Validate each response has required fields
    for (const r of d.responses as unknown[]) {
      if (
        !r ||
        typeof r !== 'object' ||
        !(r as Record<string, unknown>).questionId ||
        typeof (r as Record<string, unknown>).selectedValue !== 'number' ||
        !(r as Record<string, unknown>).answeredAt
      ) {
        deleteDraft();
        return null;
      }
    }

    return draft as AuditDraft;
  } catch {
    // EC-03: Corrupted/malformed data
    deleteDraft();
    return null;
  }
}

export function deleteDraft(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Silent fail — localStorage may be unavailable
  }
}
