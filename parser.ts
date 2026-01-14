
import { Question } from './types';

/**
 * Sanitizes LaTeX and HTML content to ensure MathJax can read it correctly.
 */
const sanitizeContent = (html: string): string => {
  return html
    .replace(/\\\\\$/g, '$') 
    .replace(/\\\$|\$\\\$/g, '$')
    .replace(/&nbsp;/g, ' ')
    .replace(/\\\[/g, '$$$$') 
    .replace(/\\\]/g, '$$$$')
    .trim();
};

/**
 * Smart Regex Parser
 * Uses lookahead patterns to identify individual question blocks and extract fields.
 */
export const parseQuestionsFromHtml = (htmlContent: string, sourceName: string): Question[] => {
  const questions: Question[] = [];
  
  // 1. Extract the main question containers using a robust regex pattern
  // This looks for the "max-width: 65%" signature and captures everything until the next block or end of file
  const blockRegex = /<div style='max-width: 65%[^>]*>([\s\S]+?)<\/div>(?=\s*(?:<div style='max-width: 65%|<\/body>|$))/gi;
  let match;

  let index = 0;
  while ((match = blockRegex.exec(htmlContent)) !== null) {
    const block = match[1];

    // 2. Extract Title (H2)
    const titleMatch = block.match(/<h2[^>]*>([\s\S]+?)<\/h2>/i);
    const title = titleMatch ? titleMatch[1].replace(/<[^>]*>/g, '').trim() : `Problem ${index + 1}`;

    // 3. Extract Meta Data from Table
    const meta: Record<string, string> = {};
    const tableMatch = block.match(/<table[^>]*>([\s\S]+?)<\/table>/i);
    if (tableMatch) {
      const rows = tableMatch[1].match(/<tr>([\s\S]+?)<\/tr>/gi) || [];
      rows.forEach(row => {
        const cells = row.match(/<td>([\s\S]+?)<\/td>/gi) || [];
        if (cells.length >= 2) {
          const key = cells[0].replace(/<\/?td>|:/gi, '').trim().toLowerCase();
          const val = cells[1].replace(/<\/?td>/gi, '').trim();
          meta[key] = val;
        }
      });
    }

    // 4. Extract Task (Everything between Task header and first Details)
    // We look for <h3>Task</h3> or similar headers
    const taskMatch = block.match(/<h3[^>]*>Task<\/h3>([\s\S]+?)(?=<details|$)/i);
    let taskHtml = taskMatch ? taskMatch[1].trim() : '';
    
    // If no Task header, take the whole block content as fallback
    if (!taskHtml) {
      taskHtml = block.replace(/<h2[\s\S]+?<\/h2>/i, '').replace(/<table[\s\S]+?<\/table>/i, '');
    }

    // 5. Extract Details (Hint, Solution, Answer)
    const detailsRegex = /<details[^>]*>([\s\S]+?)<\/details>/gi;
    let detail;
    let hint = '';
    let solution = '';
    let answer = '';

    while ((detail = detailsRegex.exec(block)) !== null) {
      const content = detail[1];
      const summaryMatch = content.match(/<summary[^>]*>([\s\S]+?)<\/summary>/i);
      const summary = summaryMatch ? summaryMatch[1].toLowerCase() : '';
      
      const body = content.replace(/<summary[\s\S]+?<\/summary>/i, '').trim();
      const bodyClean = body.replace(/<\/?p[^>]*>/gi, '').trim();

      if (summary.includes('hint')) hint = body;
      if (summary.includes('solution')) solution = body;
      if (summary.includes('answer')) {
        // Specifically grab text from list items if they exist
        const liMatch = body.match(/<li>([\s\S]+?)<\/li>/i);
        answer = liMatch ? liMatch[1].trim() : bodyClean;
      }
    }

    const parseList = (str: string) => {
      if (!str || str === '[]') return [];
      try {
        const cleaned = str.replace(/'/g, '"');
        return JSON.parse(cleaned);
      } catch {
        return str.replace(/[\[\]']/g, '').split(',').map(s => s.trim()).filter(Boolean);
      }
    };

    questions.push({
      id: `${sourceName}-${index}-${title.substring(0, 8).replace(/\s+/g, '')}`,
      title,
      topic: meta['topic'] || 'Quantitative',
      tags: parseList(meta['tags']),
      difficulty: meta['difficulty'] || 'medium',
      companies: parseList(meta['companies']),
      task: sanitizeContent(taskHtml),
      hint: sanitizeContent(hint),
      solution: sanitizeContent(solution),
      answer: answer
    });

    index++;
  }

  return questions;
};
