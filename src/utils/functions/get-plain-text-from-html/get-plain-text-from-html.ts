import { parseHtmlInert } from '../parse-html/parse-html';

export const getPlainTextFromHtml = (html: string): string => {
    const tempDiv = parseHtmlInert(html);
    tempDiv.querySelectorAll('script, style').forEach((el) => el.remove());
    return tempDiv.innerText || tempDiv.textContent || '';
};
