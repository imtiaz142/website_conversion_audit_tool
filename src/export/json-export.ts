// JSON Export per FR-20 (AC-20).
// Exports the full audit result as a downloadable .json file.

import { logger } from '../core/logger.js';
import type { AuditResult, ExportResult } from '../types.js';

export function exportJSON(auditResult: AuditResult): ExportResult {
  logger.exportInitiated('JSON');

  try {
    const json = JSON.stringify(auditResult, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `conversion-audit-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    logger.exportFailed('JSON', message);
    return { success: false, error: message };
  }
}
