import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { saveDraft, loadDraft, deleteDraft } from '../src/persistence/storage.js';
import { APP_VERSION } from '../src/config/questions.js';
import type { AuditResponse, AuditDraft } from '../src/types.js';

const STORAGE_KEY = 'website_conversion_audit_draft';

describe('Storage / Persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('test_ac17_draft_save_and_restore', () => {
    const responses: AuditResponse[] = [
      { questionId: 'ld-01', selectedValue: 3, answeredAt: '2026-01-01T00:00:00.000Z' },
      { questionId: 'ld-02', selectedValue: 1, answeredAt: '2026-01-01T00:01:00.000Z' },
      { questionId: 'ld-03', selectedValue: 4, answeredAt: '2026-01-01T00:02:00.000Z' },
    ];

    const result = saveDraft(responses, 'https://example.com');
    expect(result.success).toBe(true);

    const draft = loadDraft() as AuditDraft;
    expect(draft).not.toBeNull();
    expect(draft.responses).toHaveLength(3);
    expect(draft.savedAt).toBeTruthy();
    expect(draft.version).toBe(APP_VERSION);
    expect(draft.websiteUrl).toBe('https://example.com');
  });

  it('test_ac18_resume_restores_answers', () => {
    const responses: AuditResponse[] = [
      { questionId: 'ld-01', selectedValue: 3, answeredAt: '2026-01-01T00:00:00.000Z' },
      { questionId: 'ld-02', selectedValue: 1, answeredAt: '2026-01-01T00:01:00.000Z' },
      { questionId: 'ld-03', selectedValue: 4, answeredAt: '2026-01-01T00:02:00.000Z' },
    ];

    saveDraft(responses);
    const draft = loadDraft() as AuditDraft;

    expect(draft.responses).toHaveLength(3);
    expect(draft.responses[0].questionId).toBe('ld-01');
    expect(draft.responses[0].selectedValue).toBe(3);
    expect(draft.responses[1].questionId).toBe('ld-02');
    expect(draft.responses[1].selectedValue).toBe(1);
    expect(draft.responses[2].questionId).toBe('ld-03');
    expect(draft.responses[2].selectedValue).toBe(4);
  });

  it('test_ac19_start_fresh_deletes_draft', () => {
    saveDraft([{ questionId: 'ld-01', selectedValue: 3, answeredAt: '2026-01-01T00:00:00.000Z' }]);
    deleteDraft();
    const draft = loadDraft();
    expect(draft).toBeNull();
  });

  it('test_ec02_quota_exceeded', () => {
    const quotaError = new Error('quota exceeded');
    quotaError.name = 'QuotaExceededError';

    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key: string) => {
      if (key === '__storage_test__') return;
      throw quotaError;
    });
    const removeSpy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {});

    const result = saveDraft([
      { questionId: 'ld-01', selectedValue: 3, answeredAt: '2026-01-01T00:00:00.000Z' },
    ]);
    expect(result.success).toBe(false);
    expect(result.error).toBe('quota_exceeded');

    spy.mockRestore();
    removeSpy.mockRestore();
  });

  it('test_ec03_corrupted_draft', () => {
    localStorage.setItem(STORAGE_KEY, 'not valid json{{{');
    const draft = loadDraft();
    expect(draft).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('test_ec03_missing_fields_draft', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: APP_VERSION,
    }));
    const draft = loadDraft();
    expect(draft).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('test_ec03_invalid_response_in_draft', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: APP_VERSION,
      savedAt: new Date().toISOString(),
      responses: [{ questionId: 'ld-01' }],
    }));
    const draft = loadDraft();
    expect(draft).toBeNull();
  });

  it('test_ec08_version_mismatch', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: '0.0.1-old',
      savedAt: new Date().toISOString(),
      responses: [
        { questionId: 'ld-01', selectedValue: 3, answeredAt: '2026-01-01T00:00:00.000Z' },
      ],
    }));

    const draft = loadDraft();
    expect(draft).toEqual({ versionMismatch: true });
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
