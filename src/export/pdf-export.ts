// PDF Export per FR-20 (AC-21, EC-07).
// Generates a human-readable PDF report.

import { jsPDF } from 'jspdf';
import { CATEGORIES } from '../config/questions.js';
import { logger } from '../core/logger.js';
import type { AuditResult, ExportResult, StrengthItem, RiskItem, SuggestionItem } from '../types.js';

type FeedbackItem = StrengthItem | RiskItem | SuggestionItem;

export function exportPDF(auditResult: AuditResult): ExportResult {
  logger.exportInitiated('PDF');

  try {
    const doc = new jsPDF();
    let y = 20;
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    const contentWidth = pageWidth - margin * 2;

    // Title
    doc.setFontSize(20);
    doc.text('Website Conversion Audit Report', margin, y);
    y += 12;

    // Metadata
    doc.setFontSize(10);
    doc.setTextColor(100);
    if (auditResult.websiteUrl) {
      doc.text(`Website: ${auditResult.websiteUrl}`, margin, y);
      y += 6;
    }
    doc.text(`Date: ${new Date(auditResult.completedAt).toLocaleDateString()}`, margin, y);
    y += 6;
    doc.text(`Version: ${auditResult.version}`, margin, y);
    y += 12;

    // Total Score
    doc.setTextColor(0);
    doc.setFontSize(16);
    doc.text(`Total Score: ${auditResult.totalScore}/100`, margin, y);
    y += 8;
    doc.setFontSize(12);
    doc.text(`Rating: ${auditResult.tierLabel}`, margin, y);
    y += 12;

    // Category Scores
    doc.setFontSize(14);
    doc.text('Category Breakdown', margin, y);
    y += 8;

    doc.setFontSize(10);
    for (const cs of auditResult.categoryScores) {
      doc.text(`${cs.categoryName}: ${cs.score}/100`, margin + 4, y);
      y += 6;
    }
    y += 6;

    // Helper to add wrapped text and check for page breaks
    function addSection(title: string, items: readonly FeedbackItem[], formatter: (item: FeedbackItem) => string): void {
      if (y > 250) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text(`${title} (${items.length})`, margin, y);
      y += 8;

      doc.setFontSize(9);
      if (items.length === 0) {
        doc.setTextColor(100);
        const emptyText = title === 'Risks' ? 'No risks identified.' :
          title === 'Suggestions' ? 'No suggestions — great job!' :
            'None.';
        doc.text(emptyText, margin + 4, y);
        y += 6;
      } else {
        for (const item of items) {
          if (y > 270) {
            doc.addPage();
            y = 20;
          }
          const catName = CATEGORIES.find(c => c.id === item.category)?.name ?? item.category;
          doc.setTextColor(60);
          doc.text(`[${catName}]`, margin + 4, y);
          y += 5;
          doc.setTextColor(0);
          const lines = doc.splitTextToSize(formatter(item), contentWidth - 8);
          doc.text(lines, margin + 4, y);
          y += (lines as string[]).length * 4 + 3;
        }
      }
      y += 4;
    }

    addSection('Strengths', auditResult.strengths, (item) => (item as StrengthItem).text);
    addSection('Risks', auditResult.risks, (item) => (item as RiskItem).text);
    addSection('Suggestions', auditResult.suggestions, (item) => {
      const s = item as SuggestionItem;
      return `Issue: ${s.issue} | Action: ${s.action}`;
    });

    doc.save(`conversion-audit-${new Date().toISOString().slice(0, 10)}.pdf`);
    return { success: true };
  } catch (err: unknown) {
    // EC-07: PDF export failure
    const message = err instanceof Error ? err.message : String(err);
    logger.exportFailed('PDF', message);
    return { success: false, error: message };
  }
}
