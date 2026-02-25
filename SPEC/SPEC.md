# Spec: Website Conversion Audit Tool

**Version:** 1.1
**Status:** Draft
**Author:** Imtiaz Ali
**Last Updated:** 2026-02-24

## Overview

The Website Conversion Audit Tool is a self-contained, client-side application that enables website owners, marketers, and UX professionals to evaluate how well a website is optimized for converting visitors into leads or customers. Users answer a structured checklist of questions organized across five audit categories — Layout & Design, Call-to-Actions (CTAs), Trust Signals, Loading Speed & Performance, and User Flow & Navigation. The system applies predefined rule-based scoring logic to the user's responses and produces a numerical conversion score (0–100) along with categorized feedback: strengths (what the site does well), risks (what may be hurting conversions), and improvement suggestions (specific actions to take).

The tool solves the problem of expensive, subjective conversion audits by providing an instant, deterministic, and repeatable evaluation. It requires no external APIs, no user accounts, and no server-side processing — all logic runs in the browser. This makes it lightweight, privacy-preserving, and deployable as a static site.

## Goals

- Enable users to complete a full conversion audit in under 10 minutes.
- Produce a deterministic, reproducible conversion score from identical inputs.
- Provide categorized, actionable feedback (strengths, risks, suggestions) — not just a number.
- Cover the five core conversion factors: Layout & Design, CTAs, Trust Signals, Loading Speed & Performance, and User Flow & Navigation.
- Operate entirely client-side with zero external API dependencies.
- Allow users to export or save their audit results for later reference.

## Non-Goals (v1)

- **Automated website crawling or scraping.** The tool does not visit or analyze a live URL. Users self-report answers about their site. Adding automated analysis is a future enhancement, not a v1 concern.
- **User accounts or persistent server-side storage.** No login, no database. Results are ephemeral unless the user explicitly exports them.
- **AI/ML-based scoring.** Scoring is purely rule-based and deterministic. Machine learning models are out of scope.
- **Competitive benchmarking.** The tool does not compare a user's score against other websites or industry averages.
- **Localization / internationalization.** v1 is English-only.
- **Mobile app.** v1 is a responsive web application only.

## Actors & Context

| Actor | Role |
|-------|------|
| **Auditor (primary user)** | A website owner, marketer, UX designer, or developer who answers the checklist questions about a target website. They initiate the audit, provide all inputs, and consume the results. |
| **Browser** | The runtime environment. All scoring logic, state management, and rendering happen client-side in the user's browser. The browser is also the persistence layer (via localStorage for draft autosave and via file download for export). |

There are no backend services, background jobs, or third-party integrations.

## System Boundaries

### What this feature owns end-to-end

- The audit questionnaire: questions, categories, answer options, and their associated weights.
- The scoring engine: rule-based logic that computes a total score and per-category scores from the user's responses.
- The feedback engine: rule-based logic that maps score ranges and specific answer combinations to strengths, risks, and improvement suggestions.
- The results view: presentation of the score, category breakdown, and categorized feedback.
- The export function: generation of a downloadable report (PDF and JSON formats).
- Draft autosave: automatic saving of in-progress audits to browser localStorage.

### External systems this feature touches but does not own

- **Browser localStorage API:** Used for autosaving draft audit progress. On failure (storage quota exceeded, private browsing mode blocking storage), the system logs a warning to the browser console and continues without autosave. The user is shown a non-blocking notification: "Auto-save unavailable. Your progress will not be saved if you leave this page."
- **Browser download API (Blob + anchor click):** Used for exporting results. On failure (browser blocks download), the system displays an inline error message: "Download failed. Please check your browser's download settings and try again."

### Data ownership

- **Questionnaire definitions (questions, weights, rules):** Owned by the application, shipped as static configuration.
- **User responses:** Owned by the user. Stored only in browser memory during the session and optionally in localStorage as a draft. Never transmitted to any server.
- **Audit results (score, feedback):** Computed client-side, owned by the user. Never transmitted to any server.

### Integration points

None. The system is fully self-contained.

## State Model

The primary entity is the **Audit Session**.

### STATES

| State | Description |
|-------|-------------|
| `NOT_STARTED` | The user has landed on the tool but has not answered any questions. No audit data exists. |
| `IN_PROGRESS` | The user has answered at least one question but has not submitted the audit. A draft may exist in localStorage. |
| `COMPLETED` | The user has answered all required questions and submitted the audit. The score and feedback have been computed and are displayed. |

### TRANSITIONS

| From | To | Trigger |
|------|-----|---------|
| `NOT_STARTED` → `IN_PROGRESS` | User answers the first question or a saved draft is restored from localStorage. |
| `IN_PROGRESS` → `IN_PROGRESS` | User answers additional questions or changes previous answers (stays in same state). |
| `IN_PROGRESS` → `COMPLETED` | User clicks "Submit Audit" and all required questions have been answered. |
| `COMPLETED` → `NOT_STARTED` | User clicks "Start New Audit", which clears all session data and the localStorage draft. |
| `NOT_STARTED` → `IN_PROGRESS` | Page load detects a saved draft in localStorage and restores it. |

### INVALID TRANSITIONS

| From | To | Reason |
|------|-----|--------|
| `NOT_STARTED` → `COMPLETED` | Cannot skip the questionnaire. All required questions must be answered before scoring. |
| `COMPLETED` → `IN_PROGRESS` | A completed audit is immutable. To make changes, the user must start a new audit. This prevents confusion about which answers produced which score. |

## Observability Requirements

Since this is a client-side application with no backend, observability is implemented via browser console structured logging and optional analytics event hooks.

### LOGS

- **What must be logged (structured JSON to browser console in development mode):**
  - Audit session started (timestamp, number of questions loaded).
  - Draft restored from localStorage (timestamp, number of questions previously answered).
  - Draft saved to localStorage (timestamp, number of questions answered).
  - localStorage save failure (timestamp, error message).
  - Audit submitted (timestamp, total score, per-category scores).
  - Export initiated (timestamp, format: PDF or JSON).
  - Export failed (timestamp, format, error message).
  - Scoring engine invoked (timestamp, input hash for reproducibility verification).

- **What must NEVER appear in logs:**
  - The actual question responses (could reveal business-sensitive information about the user's website).
  - Any user-entered free-text (e.g., website URL if collected for the report header).

### METRICS / EVENTS

- `audit.started` — emitted when user begins a new audit.
- `audit.completed` — emitted when user submits a completed audit. Includes: total score, category scores, completion time in seconds.
- `audit.draft_restored` — emitted when a draft is loaded from localStorage.
- `audit.export` — emitted when user exports results. Includes: format (PDF/JSON).
- `question.answered` — emitted when user answers a question. Includes: category name, question index (not the answer itself).

[ASSUMPTION: These events are emitted to the browser console only in v1. A future version may forward them to an analytics service.]

### AUDIT / TRACEABILITY

- No compliance or regulatory requirements apply. The tool collects no PII and stores nothing server-side.
- The exported JSON report includes a timestamp, the application version, all question-answer pairs, the scoring breakdown, and the feedback — this serves as the user's own audit trail.

## Functional Requirements

### Questionnaire

**FR-01:** The system shall present audit questions organized into exactly five categories:
1. Layout & Design
2. Call-to-Actions (CTAs)
3. Trust Signals
4. Loading Speed & Performance
5. User Flow & Navigation

**FR-02:** Each category shall contain between 4 and 8 questions (inclusive), for a total of 20–40 questions across all categories.

**FR-03:** Each question shall be answered using one of the following input types:
- **Yes/No** — binary choice.
- **Rating scale** — a 5-point scale using values 0 to 4, where 0 is the worst and 4 is the best. Each rating point shall have a short descriptive label (e.g., 0 = "Not present", 4 = "Excellent"). A value of 0 ensures that the minimum possible total score is 0 (see EC-10).
- **Multiple choice** — 2 to 5 predefined options, each with a distinct score weight.

**FR-04:** Every question shall have a `weight` property (a positive number) that determines its relative contribution to the category score. The sum of weights within a category defines the maximum possible raw score for that category.

**FR-05:** The system shall display one category at a time in a step-by-step wizard format. The user can navigate forward to the next category and backward to any previously visited category.

**FR-06:** All questions within a category shall be visible on the same screen (no nested pagination within a category).

**FR-07:** The system shall display a progress indicator showing: (a) which category the user is currently on, (b) how many categories remain, and (c) the percentage of total questions answered.

### Scoring Engine

**FR-08:** The system shall compute a **per-category score** as a percentage (0–100) using the formula:
`category_score = (sum of weighted response values / maximum possible weighted value for that category) * 100`, rounded to the nearest integer.

**FR-09:** The system shall compute a **total conversion score** (0–100) as a weighted average of the five category scores. Each category has a configurable weight that represents its relative importance to overall conversion. The default category weights are:
| Category | Weight |
|----------|--------|
| Layout & Design | 20% |
| Call-to-Actions | 25% |
| Trust Signals | 20% |
| Loading Speed & Performance | 15% |
| User Flow & Navigation | 20% |

**FR-10:** The total score shall be classified into exactly one of four tiers:
| Tier | Score Range | Label |
|------|-------------|-------|
| Critical | 0–39 | "Needs Immediate Attention" |
| Poor | 40–59 | "Significant Improvements Needed" |
| Fair | 60–79 | "On the Right Track" |
| Good | 80–100 | "Well Optimized" |

**FR-11:** The scoring engine shall be deterministic: given identical inputs (same questions, same weights, same responses), it shall always produce the identical total score, identical per-category scores, and identical feedback output.

### Feedback Engine

**FR-12:** The system shall generate feedback in three categories:
- **Strengths:** Items the website is doing well based on high-scoring answers. Minimum 0, maximum equal to total number of questions.
- **Risks:** Items that may be hurting conversions based on low-scoring answers. Minimum 0, maximum equal to total number of questions.
- **Suggestions:** Specific, actionable improvement recommendations mapped to low-scoring or mid-scoring answers. Each suggestion shall include: (a) the category it belongs to, (b) a one-sentence description of the issue, and (c) a one-sentence recommended action.

**FR-13:** A "Strength" feedback item shall be generated for any question where the user's response scores at or above 80% of that question's maximum possible weighted value.

**FR-14:** A "Risk" feedback item shall be generated for any question where the user's response scores at or below 40% of that question's maximum possible weighted value.

**FR-15:** A "Suggestion" feedback item shall be generated for any question where the user's response scores below 60% of that question's maximum possible weighted value. Each suggestion shall have predefined text stored in the question configuration — the system shall not generate natural language dynamically.

### Results Display

**FR-16:** The results screen shall display:
- The total conversion score as a large, prominent number (0–100).
- The tier label (from FR-10).
- A visual score gauge or meter reflecting the total score.
- Per-category scores displayed as a bar chart or radial chart.
- Three collapsible sections: Strengths, Risks, and Suggestions. Each section shall show the count of items in its header (e.g., "Risks (5)").

**FR-17:** Each feedback item in the results shall reference the category it belongs to and the specific question it relates to.

### Persistence & Export

**FR-18:** The system shall autosave the user's in-progress responses to browser localStorage every time a question is answered. The autosave shall store: the application version, a timestamp, and all current responses keyed by question ID.

**FR-19:** On page load, if a draft exists in localStorage, the system shall display a prompt: "You have an unfinished audit from [formatted timestamp]. Would you like to resume or start fresh?" If the user chooses "Resume", the draft is restored. If the user chooses "Start Fresh", the draft is deleted from localStorage.

**FR-20:** The system shall allow the user to export completed audit results in two formats:
- **JSON:** A machine-readable file containing: application version, timestamp, website URL (if provided), all question-answer pairs, per-category scores, total score, tier, and all feedback items.
- **PDF:** A human-readable report containing: website URL (if provided), total score with tier, per-category score breakdown, and all feedback items organized by category.

**FR-21:** The system shall allow the user to optionally enter a website URL before starting the audit. This URL is used only as a label in the exported report header. The system shall not visit, crawl, or validate this URL.

### New Audit

**FR-22:** The results screen shall include a "Start New Audit" button. Clicking it shall display a confirmation dialog: "Starting a new audit will clear your current results. Continue?" On confirmation, the system transitions to `NOT_STARTED`, clears localStorage draft, and resets the questionnaire.

## Non-Functional Requirements

**NFR-01 — Performance:** The scoring engine shall compute the total score and all feedback within 100 milliseconds of the user clicking "Submit Audit" on a device with a mid-range mobile processor (equivalent to Snapdragon 665 or above). No computation shall block the main browser thread for more than 50 milliseconds.

**NFR-02 — Responsiveness:** The application shall render correctly and be fully functional on viewports from 320px to 2560px width. The layout shall adapt using responsive breakpoints at 480px, 768px, 1024px, and 1440px.

**NFR-03 — Accessibility:** The application shall conform to WCAG 2.1 Level AA. Specifically:
- All form inputs shall have associated `<label>` elements.
- Color shall not be the sole means of conveying score information (text labels and patterns must supplement color).
- All interactive elements shall be keyboard-navigable in logical tab order.
- Score visualizations (charts, gauges) shall include text alternatives.

**NFR-04 — Security:** The application shall not transmit any user data to any server. All data remains in the browser. The application shall set a strict Content Security Policy (CSP) header that blocks inline scripts and restricts resource loading to same-origin only.

**NFR-05 — Browser Compatibility:** The application shall function correctly on the latest two major versions of Chrome, Firefox, Safari, and Edge.

**NFR-06 — Bundle Size:** The total initial page load (all HTML, CSS, JS, and assets) shall not exceed 500 KB gzipped. This ensures fast loading on mobile networks.

**NFR-07 — Offline Capability:** [ASSUMPTION: v1 does not require offline/PWA support.] The application requires an initial page load from a server but does not require an ongoing network connection once loaded. All computation is client-side.

**NFR-08 — Error Response Consistency:** All user-facing error messages shall follow a consistent format: a short title (bold), a one-sentence description, and an action the user can take. Error messages shall never expose technical details (stack traces, internal state).

## Acceptance Criteria

### Questionnaire

**AC-01:**
Given the user loads the application for the first time (no draft in localStorage),
When the page finishes loading,
Then the system displays a welcome screen with an optional URL input field and a "Start Audit" button.

**AC-02:**
Given the user clicks "Start Audit",
When the first category is rendered,
Then the system displays all questions for the "Layout & Design" category, a progress indicator showing "Category 1 of 5", and 0% questions answered.

**AC-03:**
Given the user is viewing a category with 6 questions and has answered 4,
When the user views the progress indicator,
Then the percentage shown reflects 4 answered out of the total question count across all categories (not just the current category).

**AC-04:**
Given the user has answered all questions in the current category,
When the user clicks "Next",
Then the system navigates to the next category and the progress indicator updates.

**AC-05:**
Given the user is on category 3,
When the user clicks "Back",
Then the system navigates to category 2 with all previously entered answers preserved.

**AC-06:**
Given the user has not answered all required questions in the current category,
When the user clicks "Next",
Then the system highlights unanswered questions with a visible indicator and does not advance to the next category.

### Scoring

**AC-07:**
Given the user has answered all required questions across all five categories,
When the user clicks "Submit Audit",
Then the system computes and displays the total score (0–100), per-category scores (0–100 each), the tier label, and categorized feedback within 100 milliseconds.

**AC-08:**
Given two separate audit sessions with identical answers to identical questions,
When both audits are submitted,
Then both produce the exact same total score, per-category scores, and feedback items.

**AC-09:**
Given a user whose responses produce a total score of 35,
When the results are displayed,
Then the tier label shown is "Needs Immediate Attention".

**AC-10:**
Given a user whose responses produce a total score of 55,
When the results are displayed,
Then the tier label shown is "Significant Improvements Needed".

**AC-11:**
Given a user whose responses produce a total score of 72,
When the results are displayed,
Then the tier label shown is "On the Right Track".

**AC-12:**
Given a user whose responses produce a total score of 88,
When the results are displayed,
Then the tier label shown is "Well Optimized".

### Feedback

**AC-13:**
Given a question with a maximum weighted value of 10 and the user's response scores 9 (90%),
When the feedback is generated,
Then that question appears in the "Strengths" section.

**AC-14:**
Given a question with a maximum weighted value of 10 and the user's response scores 3 (30%),
When the feedback is generated,
Then that question appears in both the "Risks" section and the "Suggestions" section.

**AC-15:**
Given a question with a maximum weighted value of 10 and the user's response scores 5 (50%),
When the feedback is generated,
Then that question appears in the "Suggestions" section but not in the "Strengths" section.

**AC-16:**
Given a completed audit with at least one suggestion,
When the user views the Suggestions section,
Then each suggestion item displays: the category name, a one-sentence issue description, and a one-sentence recommended action.

### Persistence & Export

**AC-17:**
Given the user has answered 3 questions and then closes the browser tab,
When the user reopens the application,
Then the system displays a prompt offering to resume the draft or start fresh, including the timestamp of the last save.

**AC-18:**
Given the user chooses "Resume" on the draft prompt,
When the questionnaire loads,
Then all 3 previously answered questions are restored with their original values.

**AC-19:**
Given the user chooses "Start Fresh" on the draft prompt,
When the questionnaire loads,
Then all questions are unanswered and the localStorage draft is deleted.

**AC-20:**
Given a completed audit,
When the user clicks "Export as JSON",
Then the browser downloads a `.json` file containing: application version, timestamp, website URL (if provided), all question-answer pairs, per-category scores, total score, tier label, and all feedback items.

**AC-21:**
Given a completed audit,
When the user clicks "Export as PDF",
Then the browser downloads a `.pdf` file containing: website URL (if provided), total score with tier label, per-category score breakdown, and all feedback items organized by category.

### New Audit

**AC-22:**
Given the user is viewing completed results,
When the user clicks "Start New Audit" and confirms the dialog,
Then the system clears all results and the localStorage draft, and returns to the welcome screen.

**AC-23:**
Given the user is viewing completed results,
When the user clicks "Start New Audit" and cancels the dialog,
Then the results remain displayed and no data is cleared.

## Edge Cases & Error Handling

**EC-01 — localStorage unavailable:** Given the browser blocks localStorage access (e.g., private browsing mode in Safari), when the system attempts to autosave, then the system catches the error, displays a non-blocking notification "Auto-save is unavailable. Your progress will not be saved if you leave this page", and continues to function without autosave.

**EC-02 — localStorage quota exceeded:** Given localStorage is full, when the system attempts to save a draft, then the system catches the `QuotaExceededError`, displays a non-blocking notification "Auto-save failed: storage is full. Your progress will not be saved if you leave this page", and continues without autosave.

**EC-03 — Corrupted draft in localStorage:** Given localStorage contains a draft with a missing or malformed schema (e.g., missing question IDs, incompatible application version), when the system attempts to restore the draft on page load, then the system discards the corrupted draft, deletes it from localStorage, and starts a fresh audit with no error prompt shown to the user.

**EC-04 — Browser back/forward navigation during audit:** Given the user is on category 3, when the user presses the browser's back button, then the system navigates to category 2 (not to the previous webpage). The system shall manage browser history entries such that each category step is a history entry.

**EC-05 — Submit with unanswered questions:** Given the user is on the final category but has skipped questions in a previous category, when the user clicks "Submit Audit", then the system displays a message: "You have [N] unanswered questions in [category names]. Please complete all questions before submitting." and does not compute the score.

**EC-06 — Double-click on Submit:** Given the user clicks "Submit Audit", when the scoring computation is in progress, then the submit button is immediately disabled to prevent duplicate submissions. The button re-enables only if an error occurs during scoring.

**EC-07 — PDF export failure:** Given the PDF generation library throws an error (e.g., out of memory on a very old device), when the export fails, then the system displays: "PDF export failed. Try exporting as JSON instead, or refresh the page and try again."

**EC-08 — Questions configuration mismatch:** Given the application is updated and the question set changes (questions added/removed/reordered), when a user has a draft saved under a previous version, then the system detects the version mismatch, discards the incompatible draft, and starts a fresh audit. The user is shown: "The audit has been updated since your last visit. Please start a new audit."

**EC-09 — Extremely fast completion (bot or scripted):** This is a non-goal for v1. The tool does not enforce rate limiting or minimum time per question, as it runs entirely client-side and there is no server to protect.

**EC-10 — Zero score edge case:** Given a user answers every question with the lowest possible score, when the audit is submitted, then the system displays a total score of 0 with the tier "Needs Immediate Attention" and generates risk and suggestion items for every question.

**EC-11 — Perfect score edge case:** Given a user answers every question with the highest possible score, when the audit is submitted, then the system displays a total score of 100 with the tier "Well Optimized" and generates strength items for every question. The Risks and Suggestions sections display "No risks identified." and "No suggestions — great job!" respectively.

## Data Models / API Contract

There is no server API. All data is client-side. Below are the core data structures.

### Question Definition (static configuration)

```
Question {
  id:           string         // Unique identifier, e.g., "cta-03"
  category:     enum           // "layout_design" | "cta" | "trust_signals" | "performance" | "user_flow"
  text:         string         // The question displayed to the user
  helpText:     string | null  // Optional tooltip or explanation
  inputType:    enum           // "yes_no" | "rating" | "multiple_choice"
  options: [                   // Available answer choices
    {
      label:    string         // Display text
      value:    number         // Numeric score value (0 or higher)
    }
  ]
  weight:       number         // Positive number, relative importance within category
  maxValue:     number         // Computed: max option value * weight
  feedback: {
    strength:   string         // Text shown if the answer is a strength
    risk:       string         // Text shown if the answer is a risk
    suggestion: {
      issue:    string         // One-sentence issue description
      action:   string         // One-sentence recommended action
    }
  }
}
```

### Category Definition (static configuration)

```
Category {
  id:            string        // e.g., "cta"
  name:          string        // Display name, e.g., "Call-to-Actions"
  description:   string        // One-sentence description of the category
  weight:        number        // Percentage weight for total score (all categories sum to 100)
  questions:     Question[]    // Array of 4–8 questions
}
```

### User Response (session state)

```
AuditResponse {
  questionId:   string         // References Question.id
  selectedValue: number        // The numeric value of the chosen option
  answeredAt:   string         // ISO 8601 timestamp
}
```

### Draft (localStorage schema)

```
AuditDraft {
  version:      string         // Application version, e.g., "1.0.0"
  websiteUrl:   string | null  // Optional URL entered by user
  savedAt:      string         // ISO 8601 timestamp
  responses:    AuditResponse[]
}
```

### Audit Result (computed)

```
AuditResult {
  version:         string           // Application version
  websiteUrl:      string | null
  completedAt:     string           // ISO 8601 timestamp
  totalScore:      integer          // 0–100
  tier:            enum             // "critical" | "poor" | "fair" | "good"
  tierLabel:       string           // Human-readable tier label
  categoryScores: [
    {
      categoryId:  string
      categoryName: string
      score:       integer          // 0–100
      maxPossible: number
      rawScore:    number
    }
  ]
  strengths: [
    {
      questionId:  string
      category:    string
      text:        string           // Strength feedback text
    }
  ]
  risks: [
    {
      questionId:  string
      category:    string
      text:        string           // Risk feedback text
    }
  ]
  suggestions: [
    {
      questionId:  string
      category:    string
      issue:       string           // One-sentence issue
      action:      string           // One-sentence recommended action
    }
  ]
  responses:       AuditResponse[]  // Full set of user responses
}
```

## Dependencies & Assumptions

### Dependencies

- A modern web browser supporting ES2020+ (Chrome 80+, Firefox 78+, Safari 14+, Edge 80+).
- Browser localStorage API for draft persistence.
- A client-side PDF generation library (e.g., jsPDF or equivalent) for PDF export.

### Assumptions

- [ASSUMPTION: The question set is static and ships with the application. There is no admin interface to add/edit questions in v1.]
- [ASSUMPTION: Category weights (20/25/20/15/20) are hardcoded for v1. Making them user-configurable is a future enhancement.]
- [ASSUMPTION: The tool does not require offline/PWA capability. Users must load the page from a server, but no ongoing network connection is needed after load.]
- [ASSUMPTION: The optional website URL field is free-text with no validation beyond basic length (max 2048 characters). The system does not check if it is a valid URL format.]
- [ASSUMPTION: PDF export uses a client-side library. No server-side PDF rendering service is needed.]
- [ASSUMPTION: The application is deployed as a static site (e.g., on Vercel, Netlify, GitHub Pages, or similar). No server runtime is required.]

## Open Questions

| # | Question | Owner | Resolution |
|---|----------|-------|------------|
| 1 | What is the exact list of questions per category? Content needs to be authored by a conversion optimization expert. | Product / CRO Specialist | Resolved 2026-02-25. Final content provided and integrated into config/questions.ts. |
| 2 | Should the PDF report include branding (logo, company name)? If so, should the user be able to input their own branding? | Product | Unresolved |
| 3 | Should the "website URL" field validate URL format, or accept any free text (e.g., "my client's homepage")? | Product | [ASSUMPTION: free text, no validation beyond max length.] |
| 4 | Are the default category weights (20/25/20/15/20) correct, or should a CRO expert validate them? | Product / CRO Specialist | Unresolved |
| 5 | Should the tool support printing the results page directly (via `window.print()` with a print stylesheet), in addition to PDF export? | Product | Unresolved |

## Out of Scope

- **Automated URL scanning or crawling.** The tool does not visit any websites. It is checklist-based only.
- **User accounts, login, or authentication.** No identity layer exists.
- **Server-side storage of audit results.** All data is ephemeral and client-side.
- **Email or sharing of results.** Users can export and manually share files. Built-in sharing (email, link, social) is not included.
- **Multi-language support.** English only in v1.
- **Comparison of multiple audits.** Users cannot compare two audits side-by-side or track changes over time within the tool.
- **Admin panel or CMS for managing questions.** Questions are static configuration files.
- **Third-party analytics integration.** No Google Analytics, Mixpanel, or similar. Observability events go to the browser console only.
- **Custom scoring weights set by the user.** Category weights are fixed in v1.
- **Accessibility audit of the target website.** This tool audits conversion optimization, not accessibility compliance.

---

## Spec Review Checklist

- [RESOLVED] The question set (content, answer options, weights, feedback text) for all five categories has been authored and integrated. (Open Question #1 — resolved 2026-02-25)
- [BLOCKER] Category weight distribution (20/25/20/15/20) needs validation by a conversion optimization expert. Incorrect weights undermine the entire scoring model. (Open Question #4)
- [QUESTION] Should the PDF report support user branding (logo/company name)? This affects the PDF template design. (Open Question #2)
- [QUESTION] Should the results page support browser print (`Ctrl+P`) with a dedicated print stylesheet? (Open Question #5)
- [ASSUMPTION] The website URL field accepts free text with no format validation. Needs confirmation. (Open Question #3)
- [ASSUMPTION] v1 is deployed as a static site with no server component. Needs confirmation from the infrastructure team.
- [ASSUMPTION] Observability events are console-only in v1. If product requires analytics from day one, this changes the architecture.

## Change Log

### v1.1 — 2026-02-25

- **FR-03:** Clarified rating scale. The 5-point rating scale uses internal values 0–4 (not 1–5). 0 = worst, 4 = best. This ensures the minimum possible total score is 0 (EC-10 compatibility). The previous wording "1 to 5" was ambiguous about whether it referred to display labels or score values. Ambiguity surfaced during implementation at config.test.ts:40-42. Resolved 2026-02-25.
- **Open Question #1:** Resolved. The v1 question set (25 questions across 5 categories) has been finalized and integrated into config/questions.ts.
