import { $generateHtmlFromNodes } from '@lexical/html';
import { $createLinkNode, LinkNode } from '@lexical/link';
import { $createParagraphNode, $createTextNode, $getRoot, createEditor } from 'lexical';
import { sanitizeHtml } from './htmlSanitizer';

const SAFE_LINK_ATTRS = 'target="_blank" rel="noopener noreferrer"';

describe('sanitizeHtml', () => {
    describe('existing behavior', () => {
        it.each(['', undefined as unknown as string])('returns an empty string for %p', (html) => {
            expect(sanitizeHtml(html)).toBe('');
        });

        it('keeps allowed formatting tags', () => {
            expect(sanitizeHtml('<p><strong>A</strong> <em>B</em> <b>C</b> <i>D</i><br>E</p>')).toBe(
                '<p><strong>A</strong> <em>B</em> <b>C</b> <i>D</i><br>E</p>',
            );
        });

        it('strips class and style attributes', () => {
            expect(sanitizeHtml('<p class="editor" style="color: red;"><strong class="bold">A</strong></p>')).toBe(
                '<p><strong>A</strong></p>',
            );
        });

        it('collapses b > strong and i > em', () => {
            expect(sanitizeHtml('<p><b><strong>Bold</strong></b> <i><em>Italic</em></i></p>')).toBe(
                '<p><strong>Bold</strong> <em>Italic</em></p>',
            );
        });

        it('leaves b and i without a nested strong or em alone', () => {
            expect(sanitizeHtml('<p><b><em>A</em></b> <i><strong>B</strong></i></p>')).toBe(
                '<p><b><em>A</em></b> <i><strong>B</strong></i></p>',
            );
        });

        it('removes spans, including styled ones', () => {
            expect(sanitizeHtml('<p><span style="white-space: pre-wrap;">A</span> <span>B</span></p>')).toBe(
                '<p>A B</p>',
            );
        });

        it('preserves repeated spaces as non-breaking spaces', () => {
            expect(sanitizeHtml('<p>A   B</p>')).toBe('<p>A &nbsp;&nbsp;B</p>');
        });

        it('replaces blank formatting tags with their text', () => {
            expect(sanitizeHtml('<p>A<strong> </strong>B<em></em></p>')).toBe('<p>A B</p>');
        });

        it('removes blank paragraphs', () => {
            expect(sanitizeHtml('<p>A</p><p> </p><p><br></p>')).toBe('<p>A</p>');
        });

        it('removes disallowed tags and attributes but keeps their text', () => {
            expect(
                sanitizeHtml(
                    '<h1 id="x">Title</h1><div><u>A</u><img src="x.png" onerror="alert(1)"></div><script>alert(1)</script>',
                ),
            ).toBe('TitleA');
        });
    });

    describe('links', () => {
        it('keeps a safe link and enforces target and rel', () => {
            expect(sanitizeHtml('<p>Go <a href="https://example.com">here</a></p>')).toBe(
                `<p>Go <a href="https://example.com" ${SAFE_LINK_ATTRS}>here</a></p>`,
            );
        });

        it.each(['mailto:info@example.com', 'tel:+380671234567'])('keeps a %s link without target/rel', (href) => {
            expect(sanitizeHtml(`<p><a href="${href}">Contact</a></p>`)).toBe(`<p><a href="${href}">Contact</a></p>`);
        });

        it('replaces existing target and rel and strips other attributes for http links', () => {
            expect(
                sanitizeHtml(
                    '<p><a href="https://example.com" target="_self" rel="opener" title="T" onclick="alert(1)" id="x">A</a></p>',
                    { allowLinks: true },
                ),
            ).toBe(`<p><a href="https://example.com" ${SAFE_LINK_ATTRS}>A</a></p>`);
        });

        it.each([
            // eslint-disable-next-line no-script-url -- verifies script URLs are rejected
            ['javascript:', 'javascript:alert(1)'],
            ['data:', 'data:text/html,<script>alert(1)</script>'],
            ['relative', '/programs'],
            ['hash', '#section'],
            ['localhost', 'http://localhost'],
        ])('strips a %s link and keeps its text', (_, href) => {
            expect(sanitizeHtml(`<p>Go <a href="${href}">here</a></p>`, { allowLinks: true })).toBe('<p>Go here</p>');
        });

        it('replaces a blank link with its text', () => {
            expect(sanitizeHtml('<p>A<a href="https://example.com"> </a>B</p>', { allowLinks: true })).toBe(
                '<p>A B</p>',
            );
        });

        it('keeps formatting inside a link and a link inside formatting', () => {
            expect(
                sanitizeHtml(
                    '<p><a href="https://a.com"><strong>A</strong></a> <em><a href="https://b.com">B</a></em></p>',
                    { allowLinks: true },
                ),
            ).toBe(
                `<p><a href="https://a.com" ${SAFE_LINK_ATTRS}><strong>A</strong></a> <em><a href="https://b.com" ${SAFE_LINK_ATTRS}>B</a></em></p>`,
            );
        });

        it('keeps the space between adjacent links', () => {
            expect(
                sanitizeHtml('<p><a href="https://a.com">A</a> <a href="https://b.com">B</a></p>', {
                    allowLinks: true,
                }),
            ).toBe(
                `<p><a href="https://a.com" ${SAFE_LINK_ATTRS}>A</a> <a href="https://b.com" ${SAFE_LINK_ATTRS}>B</a></p>`,
            );
        });

        it('cleans the HTML that Lexical exports for a link', () => {
            const editor = createEditor({
                nodes: [LinkNode],
                theme: { link: 'editor-link', paragraph: 'editor-paragraph' },
                onError: (error) => {
                    throw error;
                },
            });

            editor.update(
                () => {
                    const link = $createLinkNode('https://example.com', {
                        target: '_blank',
                        rel: 'noopener noreferrer',
                        title: 'Title',
                    }).append($createTextNode('text'));
                    $getRoot().append($createParagraphNode().append($createTextNode('Go '), link));
                },
                { discrete: true },
            );

            const exported = editor.getEditorState().read(() => $generateHtmlFromNodes(editor));

            expect(exported).toContain('<span style="white-space: pre-wrap;">text</span></a>');
            expect(sanitizeHtml(exported, { allowLinks: true })).toBe(
                `<p>Go <a href="https://example.com" ${SAFE_LINK_ATTRS}>text</a></p>`,
            );
        });
    });
});
