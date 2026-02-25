/**
 * TEMPORARY — Placeholder question configuration.
 *
 * Open Question #1 in SPEC/SPEC.md requires a CRO (Conversion Rate
 * Optimization) specialist to author the final question set, answer options,
 * weights, and feedback text. The questions below are structural scaffolding
 * that satisfies FR-01 through FR-04 and exercises all three input types.
 * They MUST be replaced with expert-authored content before production use.
 *
 * TODO [FR-03 vs EC-10]: Rating scale display labels show "1–5" per FR-03,
 * but internal score values use 0–4 so the minimum possible total score is 0
 * (required by EC-10). This ambiguity needs a spec update to clarify whether
 * the "1 to 5" in FR-03 refers to display labels or score values.
 */

import type { Category, CategoryId, Question, QuestionOption, QuestionFeedback, InputType } from '../types.js';

export const APP_VERSION = '1.0.0' as const;

/** Compute maxValue for a question: max(option values) * weight */
function q(def: {
  id: string;
  category: CategoryId;
  text: string;
  helpText: string | null;
  inputType: InputType;
  options: readonly QuestionOption[];
  weight: number;
  feedback: QuestionFeedback;
}): Question {
  const maxOptionValue = Math.max(...def.options.map(o => o.value));
  return { ...def, maxValue: maxOptionValue * def.weight };
}

export const CATEGORIES: readonly Category[] = [
  {
    id: 'layout_design',
    name: 'Layout & Design',
    description: 'Evaluates how well the website layout supports conversion goals.',
    weight: 20,
    questions: [
      q({
        id: 'ld-01',
        category: 'layout_design',
        text: 'Does your website have a clear visual hierarchy that guides users toward conversion actions?',
        helpText: 'Visual hierarchy uses size, color, and placement to direct attention.',
        inputType: 'rating',
        options: [
          { label: 'Not present', value: 0 },
          { label: 'Barely noticeable', value: 1 },
          { label: 'Somewhat clear', value: 2 },
          { label: 'Mostly clear', value: 3 },
          { label: 'Excellent', value: 4 },
        ],
        weight: 3,
        feedback: {
          strength: 'Your website has a strong visual hierarchy that effectively guides users toward conversion actions.',
          risk: 'Your website lacks a clear visual hierarchy, making it difficult for users to know where to focus.',
          suggestion: {
            issue: 'The visual hierarchy does not clearly guide users toward conversion actions.',
            action: 'Use larger fonts, contrasting colors, and strategic placement to make key conversion elements stand out.',
          },
        },
      }),
      q({
        id: 'ld-02',
        category: 'layout_design',
        text: 'Is the above-the-fold content optimized to communicate your value proposition?',
        helpText: 'Above-the-fold is the content visible without scrolling.',
        inputType: 'yes_no',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 1 },
        ],
        weight: 3,
        feedback: {
          strength: 'Your above-the-fold content effectively communicates your value proposition.',
          risk: 'Your above-the-fold content does not clearly communicate your value proposition.',
          suggestion: {
            issue: 'The above-the-fold area fails to communicate a clear value proposition.',
            action: 'Place a clear headline, supporting subheadline, and primary CTA above the fold.',
          },
        },
      }),
      q({
        id: 'ld-03',
        category: 'layout_design',
        text: 'How would you rate the use of whitespace and readability on your pages?',
        helpText: 'Good whitespace improves readability and reduces cognitive load.',
        inputType: 'rating',
        options: [
          { label: 'Not present', value: 0 },
          { label: 'Barely noticeable', value: 1 },
          { label: 'Somewhat clear', value: 2 },
          { label: 'Mostly clear', value: 3 },
          { label: 'Excellent', value: 4 },
        ],
        weight: 2,
        feedback: {
          strength: 'Your pages use whitespace effectively, creating a clean and readable layout.',
          risk: 'Poor whitespace usage makes your pages feel cluttered and hard to read.',
          suggestion: {
            issue: 'Pages feel cluttered with insufficient whitespace between elements.',
            action: 'Increase padding and margins around key content blocks to improve readability.',
          },
        },
      }),
      q({
        id: 'ld-04',
        category: 'layout_design',
        text: 'Is the website design consistent across all pages (colors, fonts, spacing)?',
        helpText: 'Consistency builds trust and reduces friction.',
        inputType: 'multiple_choice',
        options: [
          { label: 'Very inconsistent across pages', value: 0 },
          { label: 'Some pages differ noticeably', value: 1 },
          { label: 'Mostly consistent with minor variations', value: 2 },
          { label: 'Fully consistent across all pages', value: 3 },
        ],
        weight: 2,
        feedback: {
          strength: 'Your website maintains a consistent design across all pages, building user trust.',
          risk: 'Inconsistent design across pages may confuse users and reduce trust.',
          suggestion: {
            issue: 'Design elements vary inconsistently across different pages.',
            action: 'Create and follow a design system with defined colors, typography, and spacing rules.',
          },
        },
      }),
      q({
        id: 'ld-05',
        category: 'layout_design',
        text: 'Does your website use images and media that support the conversion message?',
        helpText: 'Relevant media reinforces the value proposition and builds emotional connection.',
        inputType: 'rating',
        options: [
          { label: 'Not present', value: 0 },
          { label: 'Barely noticeable', value: 1 },
          { label: 'Somewhat clear', value: 2 },
          { label: 'Mostly clear', value: 3 },
          { label: 'Excellent', value: 4 },
        ],
        weight: 2,
        feedback: {
          strength: 'Your images and media effectively support the conversion message.',
          risk: 'Images and media do not support or may distract from the conversion message.',
          suggestion: {
            issue: 'Media on the site does not reinforce the conversion message.',
            action: 'Replace generic stock photos with relevant images that demonstrate your product or service value.',
          },
        },
      }),
    ],
  },
  {
    id: 'cta',
    name: 'Call-to-Actions (CTAs)',
    description: 'Evaluates the effectiveness and placement of call-to-action elements.',
    weight: 25,
    questions: [
      q({
        id: 'cta-01',
        category: 'cta',
        text: 'Is there a clear primary call-to-action on every key landing page?',
        helpText: 'Each page should have one dominant CTA that drives the main conversion goal.',
        inputType: 'yes_no',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 1 },
        ],
        weight: 4,
        feedback: {
          strength: 'Every key landing page features a clear primary call-to-action.',
          risk: 'Key landing pages are missing a clear primary call-to-action.',
          suggestion: {
            issue: 'Some or all key landing pages lack a clear primary CTA.',
            action: 'Add a prominent, action-oriented CTA button above the fold on every landing page.',
          },
        },
      }),
      q({
        id: 'cta-02',
        category: 'cta',
        text: 'How visually prominent are your CTA buttons compared to other page elements?',
        helpText: 'CTAs should stand out through size, color contrast, and placement.',
        inputType: 'rating',
        options: [
          { label: 'Not present', value: 0 },
          { label: 'Barely noticeable', value: 1 },
          { label: 'Somewhat clear', value: 2 },
          { label: 'Mostly clear', value: 3 },
          { label: 'Excellent', value: 4 },
        ],
        weight: 3,
        feedback: {
          strength: 'Your CTA buttons are visually prominent and draw user attention effectively.',
          risk: 'CTA buttons blend in with other elements and fail to draw attention.',
          suggestion: {
            issue: 'CTA buttons are not visually distinct from surrounding content.',
            action: 'Use contrasting colors, larger size, and ample whitespace around CTAs to make them stand out.',
          },
        },
      }),
      q({
        id: 'cta-03',
        category: 'cta',
        text: 'Do your CTA buttons use action-oriented, benefit-driven text?',
        helpText: 'e.g., "Get Your Free Trial" is better than "Submit".',
        inputType: 'multiple_choice',
        options: [
          { label: 'Generic text like "Submit" or "Click here"', value: 0 },
          { label: 'Action-oriented but not benefit-driven', value: 1 },
          { label: 'Action-oriented and somewhat benefit-driven', value: 2 },
          { label: 'Compelling, action-oriented, and benefit-driven', value: 3 },
        ],
        weight: 3,
        feedback: {
          strength: 'Your CTAs use compelling, action-oriented, benefit-driven text.',
          risk: 'CTA text is generic and does not communicate value to users.',
          suggestion: {
            issue: 'CTA button text is generic and not benefit-driven.',
            action: 'Rewrite CTAs to communicate specific benefits, e.g., "Start Saving Today" instead of "Submit".',
          },
        },
      }),
      q({
        id: 'cta-04',
        category: 'cta',
        text: 'Are CTAs placed at multiple strategic points throughout the page?',
        helpText: 'Long pages benefit from repeated CTAs at logical break points.',
        inputType: 'yes_no',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 1 },
        ],
        weight: 2,
        feedback: {
          strength: 'CTAs are strategically placed at multiple points throughout your pages.',
          risk: 'CTAs are not repeated at strategic points, reducing conversion opportunities.',
          suggestion: {
            issue: 'CTAs appear only once on the page, missing conversion opportunities.',
            action: 'Add CTAs at the top, middle, and bottom of long pages, and after key selling points.',
          },
        },
      }),
      q({
        id: 'cta-05',
        category: 'cta',
        text: 'Do you minimize the number of form fields in your conversion forms?',
        helpText: 'Fewer fields generally means higher completion rates.',
        inputType: 'multiple_choice',
        options: [
          { label: 'More than 8 fields', value: 0 },
          { label: '6-8 fields', value: 1 },
          { label: '3-5 fields', value: 2 },
          { label: '1-2 fields (e.g., email only)', value: 3 },
        ],
        weight: 3,
        feedback: {
          strength: 'Your conversion forms are streamlined with minimal required fields.',
          risk: 'Too many form fields may be causing high abandonment rates.',
          suggestion: {
            issue: 'Conversion forms have too many fields, increasing friction.',
            action: 'Reduce form fields to the absolute minimum needed. Consider progressive profiling for additional data.',
          },
        },
      }),
    ],
  },
  {
    id: 'trust_signals',
    name: 'Trust Signals',
    description: 'Evaluates the presence and effectiveness of trust-building elements.',
    weight: 20,
    questions: [
      q({
        id: 'ts-01',
        category: 'trust_signals',
        text: 'Does your website display customer testimonials or reviews?',
        helpText: 'Social proof is one of the strongest trust signals for conversion.',
        inputType: 'multiple_choice',
        options: [
          { label: 'No testimonials or reviews', value: 0 },
          { label: 'A few generic testimonials', value: 1 },
          { label: 'Several testimonials with names', value: 2 },
          { label: 'Detailed testimonials with photos, names, and results', value: 3 },
        ],
        weight: 3,
        feedback: {
          strength: 'Your website features detailed, credible testimonials that build strong trust.',
          risk: 'Lack of testimonials or reviews weakens social proof and reduces trust.',
          suggestion: {
            issue: 'Customer testimonials are absent or lack credibility.',
            action: 'Add detailed testimonials with customer photos, full names, and specific results or metrics.',
          },
        },
      }),
      q({
        id: 'ts-02',
        category: 'trust_signals',
        text: 'Are trust badges, certifications, or security seals displayed near conversion points?',
        helpText: 'e.g., SSL badges, payment provider logos, industry certifications.',
        inputType: 'yes_no',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 1 },
        ],
        weight: 3,
        feedback: {
          strength: 'Trust badges and security seals are prominently displayed near conversion points.',
          risk: 'Missing trust badges near conversion points may cause users to hesitate.',
          suggestion: {
            issue: 'No trust badges or security seals near conversion points.',
            action: 'Add recognized trust badges (SSL, payment security, industry certifications) near forms and checkout.',
          },
        },
      }),
      q({
        id: 'ts-03',
        category: 'trust_signals',
        text: 'Is your contact information easily accessible (phone, email, address)?',
        helpText: 'Visible contact info reassures visitors that you are a legitimate business.',
        inputType: 'yes_no',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 1 },
        ],
        weight: 2,
        feedback: {
          strength: 'Contact information is easily accessible, building user confidence.',
          risk: 'Contact information is hard to find, which may reduce user trust.',
          suggestion: {
            issue: 'Contact information is not easily accessible to visitors.',
            action: 'Add phone, email, and physical address to the header, footer, or a dedicated contact page.',
          },
        },
      }),
      q({
        id: 'ts-04',
        category: 'trust_signals',
        text: 'Does your website have a clear privacy policy and terms of service?',
        helpText: 'Transparent policies signal professionalism and build trust.',
        inputType: 'yes_no',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 1 },
        ],
        weight: 2,
        feedback: {
          strength: 'Your website has clear privacy policy and terms of service pages.',
          risk: 'Missing or unclear privacy policy and terms of service.',
          suggestion: {
            issue: 'Privacy policy and/or terms of service are missing or unclear.',
            action: 'Create and link clear privacy policy and terms of service pages in your footer.',
          },
        },
      }),
      q({
        id: 'ts-05',
        category: 'trust_signals',
        text: 'How would you rate the professional appearance and credibility of your website?',
        helpText: 'Professional design signals competence and trustworthiness.',
        inputType: 'rating',
        options: [
          { label: 'Not present', value: 0 },
          { label: 'Barely noticeable', value: 1 },
          { label: 'Somewhat clear', value: 2 },
          { label: 'Mostly clear', value: 3 },
          { label: 'Excellent', value: 4 },
        ],
        weight: 2,
        feedback: {
          strength: 'Your website projects a highly professional and credible image.',
          risk: 'The website does not look professional, which may drive visitors away.',
          suggestion: {
            issue: 'The website lacks a professional appearance.',
            action: 'Invest in professional design with consistent branding, high-quality images, and modern typography.',
          },
        },
      }),
    ],
  },
  {
    id: 'performance',
    name: 'Loading Speed & Performance',
    description: 'Evaluates website loading speed and technical performance factors.',
    weight: 15,
    questions: [
      q({
        id: 'perf-01',
        category: 'performance',
        text: 'How fast does your main landing page load on a mobile device?',
        helpText: 'Page load speed directly impacts bounce rates and conversions.',
        inputType: 'multiple_choice',
        options: [
          { label: 'More than 5 seconds', value: 0 },
          { label: '3-5 seconds', value: 1 },
          { label: '2-3 seconds', value: 2 },
          { label: 'Under 2 seconds', value: 3 },
        ],
        weight: 4,
        feedback: {
          strength: 'Your landing page loads quickly, minimizing bounce rates.',
          risk: 'Slow page load times are likely causing significant visitor drop-off.',
          suggestion: {
            issue: 'Page load time is too slow for optimal conversion performance.',
            action: 'Optimize images, enable caching, minimize JavaScript, and use a CDN to improve load times.',
          },
        },
      }),
      q({
        id: 'perf-02',
        category: 'performance',
        text: 'Are your images optimized for web (compressed, properly sized, modern formats)?',
        helpText: 'Unoptimized images are the most common cause of slow page loads.',
        inputType: 'yes_no',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 1 },
        ],
        weight: 3,
        feedback: {
          strength: 'Images are well-optimized for fast loading.',
          risk: 'Unoptimized images are likely slowing down your page load times.',
          suggestion: {
            issue: 'Images are not optimized for web delivery.',
            action: 'Compress images, use modern formats (WebP/AVIF), and implement lazy loading.',
          },
        },
      }),
      q({
        id: 'perf-03',
        category: 'performance',
        text: 'Is your website fully functional and readable on mobile devices?',
        helpText: 'Mobile-first design is critical as most traffic comes from mobile.',
        inputType: 'rating',
        options: [
          { label: 'Not present', value: 0 },
          { label: 'Barely noticeable', value: 1 },
          { label: 'Somewhat clear', value: 2 },
          { label: 'Mostly clear', value: 3 },
          { label: 'Excellent', value: 4 },
        ],
        weight: 3,
        feedback: {
          strength: 'Your website is fully functional and provides an excellent mobile experience.',
          risk: 'Poor mobile experience may be driving away a large portion of your audience.',
          suggestion: {
            issue: 'The website does not work well on mobile devices.',
            action: 'Implement responsive design, test on multiple devices, and prioritize mobile usability.',
          },
        },
      }),
      q({
        id: 'perf-04',
        category: 'performance',
        text: 'Do interactive elements (buttons, forms, menus) respond without noticeable delay?',
        helpText: 'Laggy interactions frustrate users and reduce conversions.',
        inputType: 'yes_no',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 1 },
        ],
        weight: 2,
        feedback: {
          strength: 'Interactive elements respond quickly, providing a smooth user experience.',
          risk: 'Laggy interactive elements may frustrate users and reduce conversions.',
          suggestion: {
            issue: 'Interactive elements have noticeable response delays.',
            action: 'Optimize JavaScript execution, reduce DOM complexity, and defer non-critical scripts.',
          },
        },
      }),
      q({
        id: 'perf-05',
        category: 'performance',
        text: 'Does your website avoid intrusive interstitials or pop-ups that block content?',
        helpText: 'Intrusive pop-ups hurt SEO and annoy users.',
        inputType: 'yes_no',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 1 },
        ],
        weight: 2,
        feedback: {
          strength: 'Your website avoids intrusive pop-ups that block content.',
          risk: 'Intrusive pop-ups or interstitials are hurting user experience and may impact SEO.',
          suggestion: {
            issue: 'Intrusive interstitials or pop-ups block content and frustrate users.',
            action: 'Replace intrusive pop-ups with non-blocking slide-ins or banners that do not cover main content.',
          },
        },
      }),
    ],
  },
  {
    id: 'user_flow',
    name: 'User Flow & Navigation',
    description: 'Evaluates how easily users can find what they need and complete conversion paths.',
    weight: 20,
    questions: [
      q({
        id: 'uf-01',
        category: 'user_flow',
        text: 'Can users reach any key page within 3 clicks from the homepage?',
        helpText: 'The 3-click rule ensures important content is easily accessible.',
        inputType: 'yes_no',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 1 },
        ],
        weight: 3,
        feedback: {
          strength: 'Key pages are easily accessible within 3 clicks from the homepage.',
          risk: 'Important pages require too many clicks, creating friction in the user journey.',
          suggestion: {
            issue: 'Key pages are buried too deep in the site structure.',
            action: 'Restructure navigation to ensure all important pages are within 3 clicks of the homepage.',
          },
        },
      }),
      q({
        id: 'uf-02',
        category: 'user_flow',
        text: 'Is the main navigation menu clear, concise, and easy to use?',
        helpText: 'Navigation should use familiar patterns and clear labels.',
        inputType: 'rating',
        options: [
          { label: 'Not present', value: 0 },
          { label: 'Barely noticeable', value: 1 },
          { label: 'Somewhat clear', value: 2 },
          { label: 'Mostly clear', value: 3 },
          { label: 'Excellent', value: 4 },
        ],
        weight: 3,
        feedback: {
          strength: 'Your navigation is clear, concise, and easy to use.',
          risk: 'Confusing navigation may cause visitors to leave before converting.',
          suggestion: {
            issue: 'Navigation is unclear or overly complex.',
            action: 'Simplify navigation labels, limit top-level items to 5-7, and use standard placement patterns.',
          },
        },
      }),
      q({
        id: 'uf-03',
        category: 'user_flow',
        text: 'Is there a clear path from landing to conversion (minimal distractions)?',
        helpText: 'Remove unnecessary links, sidebars, or options that pull users off the conversion path.',
        inputType: 'rating',
        options: [
          { label: 'Not present', value: 0 },
          { label: 'Barely noticeable', value: 1 },
          { label: 'Somewhat clear', value: 2 },
          { label: 'Mostly clear', value: 3 },
          { label: 'Excellent', value: 4 },
        ],
        weight: 3,
        feedback: {
          strength: 'Your conversion path is clear with minimal distractions.',
          risk: 'Too many distractions pull users away from the conversion path.',
          suggestion: {
            issue: 'The path from landing to conversion has too many distractions.',
            action: 'Remove or minimize sidebar links, competing CTAs, and unnecessary elements on conversion pages.',
          },
        },
      }),
      q({
        id: 'uf-04',
        category: 'user_flow',
        text: 'Does your website have a search function that works effectively?',
        helpText: 'Search helps users find specific content quickly.',
        inputType: 'multiple_choice',
        options: [
          { label: 'No search function', value: 0 },
          { label: 'Search exists but returns poor results', value: 1 },
          { label: 'Search works reasonably well', value: 2 },
          { label: 'Search is fast, accurate, and prominent', value: 3 },
        ],
        weight: 2,
        feedback: {
          strength: 'Your site search is fast, accurate, and prominently placed.',
          risk: 'Missing or poor search functionality makes it hard for users to find what they need.',
          suggestion: {
            issue: 'Site search is missing or returns poor results.',
            action: 'Implement or improve site search with autocomplete, filters, and relevant result ranking.',
          },
        },
      }),
      q({
        id: 'uf-05',
        category: 'user_flow',
        text: 'Do error pages (404, form errors) guide users back to useful content?',
        helpText: 'Good error handling prevents users from leaving the site entirely.',
        inputType: 'yes_no',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 1 },
        ],
        weight: 2,
        feedback: {
          strength: 'Error pages gracefully guide users back to useful content.',
          risk: 'Poor error handling may cause users to leave your site entirely.',
          suggestion: {
            issue: 'Error pages do not guide users back to useful content.',
            action: 'Create custom 404 and error pages with navigation links, search, and popular content suggestions.',
          },
        },
      }),
    ],
  },
];

export function getAllQuestions(): readonly Question[] {
  return CATEGORIES.flatMap(cat => cat.questions);
}

export function getTotalQuestionCount(): number {
  return getAllQuestions().length;
}
