/**
 * Parses untrusted HTML into an inert document: no images are loaded and no handlers run,
 * unlike `document.createElement('div').innerHTML = html`, where the element belongs to the live document.
 * Unlike DOMParser().parseFromString, it keeps leading whitespace, as innerHTML on a div does.
 */
export const parseHtmlInert = (html: string): HTMLElement => {
    const doc = document.implementation.createHTMLDocument('');
    doc.body.innerHTML = html;
    return doc.body;
};
