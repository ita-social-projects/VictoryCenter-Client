import { $generateHtmlFromNodes } from '@lexical/html';
import { $createLinkNode, LinkNode } from '@lexical/link';
import { $createParagraphNode, $createTextNode, $getRoot, createEditor } from 'lexical';
import { LINK_REL, LINK_TARGET } from '@/utils/functions/link-url/link-url';
import { ALLOW_LINKS_BY_DEFAULT } from '@/utils/functions/rich-text-policy/rich-text-policy';
import { sanitizeHtml } from './htmlSanitizer';

// eslint-disable-next-line no-script-url -- verifies script URLs are rejected
const JAVASCRIPT_URL = 'javascript:alert(1)';
const NEW_TAB = `target="${LINK_TARGET}" rel="${LINK_REL}"`;

type Case = [name: string, input: string, expected: string];

const p = (inner: string) => `<p>${inner}</p>`;
/** An http(s) link as the sanitizer outputs it. */
const webLink = (href: string, text: string) => `<a href="${href}" ${NEW_TAB}>${text}</a>`;
/** A mailto:/tel: link as the sanitizer outputs it: no target and rel. */
const plainLink = (href: string, text: string) => `<a href="${href}">${text}</a>`;

const withLinks = (html: string) => sanitizeHtml(html, { allowLinks: true });
const withoutLinks = (html: string) => sanitizeHtml(html, { allowLinks: false });
const exportLexicalLink = () => {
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
                target: LINK_TARGET,
                rel: LINK_REL,
                title: 'Title',
            }).append($createTextNode('text'));
            $getRoot().append($createParagraphNode().append($createTextNode('Go '), link));
        },
        { discrete: true },
    );

    return editor.getEditorState().read(() => $generateHtmlFromNodes(editor));
};

describe('sanitizeHtml', () => {
    describe('formatting and structure', () => {
        it.each(['', undefined as unknown as string])('returns an empty string for %p', (html) => {
            expect(sanitizeHtml(html)).toBe('');
        });

        it.each<Case>([
            [
                'keeps allowed formatting tags',
                '<p><strong>A</strong> <em>B</em> <b>C</b> <i>D</i><br>E</p>',
                '<p><strong>A</strong> <em>B</em> <b>C</b> <i>D</i><br>E</p>',
            ],
            [
                'strips class and style attributes',
                '<p class="editor" style="color: red;"><strong class="bold">A</strong></p>',
                '<p><strong>A</strong></p>',
            ],
            [
                'collapses b > strong and i > em',
                '<p><b><strong>Bold</strong></b> <i><em>Italic</em></i></p>',
                '<p><strong>Bold</strong> <em>Italic</em></p>',
            ],
            [
                'leaves b and i without a nested strong or em alone',
                '<p><b><em>A</em></b> <i><strong>B</strong></i></p>',
                '<p><b><em>A</em></b> <i><strong>B</strong></i></p>',
            ],
            [
                'removes spans, including styled ones',
                '<p><span style="white-space: pre-wrap;">A</span> <span>B</span></p>',
                '<p>A B</p>',
            ],
            ['preserves repeated spaces as non-breaking spaces', '<p>A   B</p>', '<p>A &nbsp;&nbsp;B</p>'],
            ['replaces blank formatting tags with their text', '<p>A<strong> </strong>B<em></em></p>', '<p>A B</p>'],
            ['removes blank paragraphs', '<p>A</p><p> </p><p><br></p>', '<p>A</p>'],
            [
                'removes disallowed tags and attributes but keeps their text',
                '<h1 id="x">Title</h1><div><u>A</u><img src="x.png" onerror="alert(1)"></div><script>alert(1)</script>',
                'TitleA',
            ],
            [
                'drops the <style> and <meta> that Word and Outlook add to pasted HTML',
                '<meta charset="utf-8"><style>p { color: red; }</style><p>A</p>',
                '<p>A</p>',
            ],
        ])('%s', (_, input, expected) => {
            expect(sanitizeHtml(input)).toBe(expected);
        });
    });

    describe('links allowed', () => {
        it.each<Case>([
            [
                'keeps a safe link and enforces target and rel',
                '<p>Go <a href="https://example.com">here</a></p>',
                p(`Go ${webLink('https://example.com', 'here')}`),
            ],
            [
                'replaces existing target and rel and strips other attributes',
                '<p><a href="https://example.com" target="_self" rel="opener" title="T" onclick="alert(1)" id="x">A</a></p>',
                p(webLink('https://example.com', 'A')),
            ],
            [
                'keeps formatting inside a link and a link inside formatting',
                '<p><a href="https://a.com"><strong>A</strong></a> <em><a href="https://b.com">B</a></em></p>',
                p(`${webLink('https://a.com', '<strong>A</strong>')} <em>${webLink('https://b.com', 'B')}</em>`),
            ],
            [
                'keeps the space between adjacent links',
                '<p><a href="https://a.com">A</a> <a href="https://b.com">B</a></p>',
                p(`${webLink('https://a.com', 'A')} ${webLink('https://b.com', 'B')}`),
            ],
            ['replaces a blank link with its text', '<p>A<a href="https://example.com"> </a>B</p>', '<p>A B</p>'],
        ])('%s', (_, input, expected) => {
            expect(withLinks(input)).toBe(expected);
        });

        it.each(['mailto:info@example.com', 'tel:+380671234567'])('keeps a %s link without target and rel', (href) => {
            expect(withLinks(p(plainLink(href, 'Contact')))).toBe(p(plainLink(href, 'Contact')));
        });

        it.each([
            // eslint-disable-next-line no-script-url
            ['javascript:', JAVASCRIPT_URL],
            ['data:', 'data:text/html,<script>alert(1)</script>'],
            ['relative', '/programs'],
            ['hash', '#section'],
            ['localhost', 'http://localhost'],
            ['credentials', 'https://google.com@evil.com'],
            ['mailto: with a query', 'mailto:a@b.com?bcc=c@d.com'],
            ['tel: with letters', 'tel:abc'],
        ])('strips a %s link and keeps its text', (_, href) => {
            expect(withLinks(`<p>Go <a href="${href}">here</a></p>`)).toBe('<p>Go here</p>');
        });

        it('cleans the HTML that Lexical exports for a link', () => {
            const exported = exportLexicalLink();

            expect(exported).toContain('<span style="white-space: pre-wrap;">text</span></a>');
            expect(withLinks(exported)).toBe(p(`Go ${webLink('https://example.com', 'text')}`));
        });
    });

    describe('links not allowed', () => {
        it.each<Case>([
            ['unwraps a link and keeps its text', '<p>Go <a href="https://example.com">here</a></p>', '<p>Go here</p>'],
            [
                'unwraps mailto: and tel: links',
                '<p><a href="mailto:a@b.com">A</a> <a href="tel:+380671234567">B</a></p>',
                '<p>A B</p>',
            ],
            [
                'keeps the formatting inside an unwrapped link',
                '<p><a href="https://a.com"><strong>A</strong></a></p>',
                '<p><strong>A</strong></p>',
            ],
        ])('%s', (_, input, expected) => {
            expect(withoutLinks(input)).toBe(expected);
        });
    });

    describe('allowLinks default', () => {
        it('follows ALLOW_LINKS_BY_DEFAULT when the option is not passed', () => {
            const html = '<p>Go <a href="https://example.com">here</a></p>';

            expect(sanitizeHtml(html)).toBe(sanitizeHtml(html, { allowLinks: ALLOW_LINKS_BY_DEFAULT }));
        });
    });
});
