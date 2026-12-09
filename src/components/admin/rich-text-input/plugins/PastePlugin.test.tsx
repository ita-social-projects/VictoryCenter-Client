import { render } from '@testing-library/react';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $generateHtmlFromNodes } from '@lexical/html';
import { $isLinkNode, LinkNode } from '@lexical/link';
import { $createParagraphNode, $createTextNode, $getRoot, createEditor, LexicalEditor, PASTE_COMMAND } from 'lexical';
import { $getRichTextContent } from '@/utils/functions/rich-text-content/rich-text-content';
import { LINK_REL, LINK_TARGET } from '@/utils/functions/link-url/link-url';
import { PastePlugin, PastePluginOptions, registerPaste } from './PastePlugin';

// eslint-disable-next-line no-script-url -- verifies script URLs are rejected
const JAVASCRIPT_URL = 'javascript:alert(1)';
const NEW_TAB = { target: LINK_TARGET, rel: LINK_REL };

const throwError = (error: Error) => {
    throw error;
};

/** Selects `text` from anchorOffset to focusOffset collapsed caret at the end by default */
const setupContent = (editor: LexicalEditor, text: string, anchorOffset = text.length, focusOffset = anchorOffset) =>
    editor.update(
        () => {
            const textNode = $createTextNode(text);
            $getRoot().clear().append($createParagraphNode().append(textNode));
            textNode.select(anchorOffset, focusOffset);
        },
        { discrete: true },
    );

const createTestEditor = (
    text: string,
    anchorOffset = text.length,
    focusOffset = anchorOffset,
    options?: PastePluginOptions,
) => {
    const editor = createEditor({ nodes: [LinkNode], onError: throwError });
    registerPaste(editor, options);
    setupContent(editor, text, anchorOffset, focusOffset);
    return editor;
};

const createPasteEvent = (data: Record<string, string>) =>
    ({
        clipboardData: { getData: (type: string) => data[type] ?? '' },
        preventDefault: jest.fn(),
    }) as unknown as ClipboardEvent;

const paste = (editor: LexicalEditor, event: ClipboardEvent) => {
    let handled = false;
    editor.update(() => (handled = editor.dispatchCommand(PASTE_COMMAND, event)), { discrete: true });
    return handled;
};

const pasteHtml = (editor: LexicalEditor, html: string, text = '') =>
    paste(editor, createPasteEvent({ 'text/html': html, 'text/plain': text }));

const pasteText = (editor: LexicalEditor, text: string) => paste(editor, createPasteEvent({ 'text/plain': text }));

const read = <T,>(editor: LexicalEditor, fn: () => T) => editor.getEditorState().read(fn);

const getContent = (editor: LexicalEditor) => read(editor, $getRichTextContent);

const getHtml = (editor: LexicalEditor) =>
    read(editor, () => $generateHtmlFromNodes(editor))
        .replace(/ (class|style|dir)="[^"]*"/g, '')
        .replace(/<\/?span>/g, '');

const getLinks = (editor: LexicalEditor) =>
    read(editor, () =>
        $getRoot()
            .getAllTextNodes()
            .map((node) => node.getParent())
            .filter($isLinkNode)
            .map((link) => ({
                url: link.getURL(),
                target: link.getTarget(),
                rel: link.getRel(),
                text: link.getTextContent(),
            })),
    );

const getTextFormats = (editor: LexicalEditor) =>
    read(editor, () =>
        $getRoot()
            .getAllTextNodes()
            .map((node) => ({
                text: node.getTextContent(),
                bold: node.hasFormat('bold'),
                italic: node.hasFormat('italic'),
            })),
    );

const getParagraphCount = (editor: LexicalEditor) => read(editor, () => $getRoot().getChildrenSize());

const expectNoLinks = (editor: LexicalEditor, content: string) => {
    expect(getLinks(editor)).toEqual([]);
    expect(getContent(editor)).toBe(content);
};

describe('registerPaste', () => {
    it('pastes the lines of a plain text as line breaks in the current paragraph', () => {
        const editor = createTestEditor('abc');

        pasteText(editor, 'de\r\nfg');

        expect(getContent(editor)).toBe('abcde\nfg');
        expect(getParagraphCount(editor)).toBe(1);
    });

    it('pastes HTML paragraphs as line breaks and keeps their formatting', () => {
        const editor = createTestEditor('abc');

        pasteHtml(editor, '<p>de</p><p><b>fg</b></p>', 'de\n\nfg');

        expect(getContent(editor)).toBe('abcde\nfg');
        expect(getParagraphCount(editor)).toBe(1);
        expect(getTextFormats(editor)).toContainEqual({ text: 'fg', bold: true, italic: false });
    });

    it('pastes the plain text when the HTML is the same text', () => {
        const editor = createTestEditor('');

        pasteHtml(editor, 'a\nb', 'a\nb');

        expect(getContent(editor)).toBe('a\nb');
    });

    it('leaves the paste to Lexical when there is no text in the clipboard', () => {
        const editor = createTestEditor('abc');
        const event = createPasteEvent({});

        expect(paste(editor, event)).toBe(false);
        expect(event.preventDefault).not.toHaveBeenCalled();
        expect(getContent(editor)).toBe('abc');
    });
});

describe('registerPaste: pasted HTML structure', () => {
    it.each([
        ['divs', '<div>a</div><div>b</div>', 'a\nb'],
        ['a list', '<ul><li>Перший</li><li>Другий</li></ul>', 'Перший\nДругий'],
        ['an ordered list', '<ol><li>1</li><li>2</li></ol>', '1\n2'],
        ['headings', '<h1>Title</h1><h2>Sub</h2>', 'Title\nSub'],
        ['paragraphs', '<p>a</p><p>b</p>', 'a\nb'],
    ])('puts line breaks between the blocks of %s', (_, html, expected) => {
        const editor = createTestEditor('');

        pasteHtml(editor, html, 'x');

        expect(getContent(editor)).toBe(expected);
        expect(getParagraphCount(editor)).toBe(1);
    });

    it('keeps an empty pasted paragraph as a line break (the editor output is sanitized later)', () => {
        const editor = createTestEditor('');

        pasteHtml(editor, '<p>a</p><p></p><p>b</p>', 'a\n\nb');

        expect(getContent(editor)).toBe('a\n\nb');
    });
});

describe('registerPaste: pasted formatting', () => {
    it.each([
        [
            'a Google Docs wrapper around plain text',
            '<b style="font-weight:normal" id="docs-internal-guid-1">plain</b>',
            [{ text: 'plain', bold: false, italic: false }],
        ],
        [
            'bold text inside a Google Docs wrapper',
            '<b style="font-weight:normal"><span style="font-weight:700">bold</span></b>',
            [{ text: 'bold', bold: true, italic: false }],
        ],
        [
            'a span with font-weight:700',
            '<span style="font-weight:700">bold</span>',
            [{ text: 'bold', bold: true, italic: false }],
        ],
        [
            'a span with font-style:italic',
            '<span style="font-style:italic">italic</span>',
            [{ text: 'italic', bold: false, italic: true }],
        ],
        ['a plain <b>', '<b>bold</b>', [{ text: 'bold', bold: true, italic: false }]],
        ['an <i>', '<i>italic</i>', [{ text: 'italic', bold: false, italic: true }]],
    ])('reads the formatting of %s', (_, html, expected) => {
        const editor = createTestEditor('');

        pasteHtml(editor, html, 'x');

        expect(getTextFormats(editor)).toEqual(expected);
    });
});

describe('registerPaste: content that must not reach the field', () => {
    it.each([
        ['a <style> (Word, Outlook)', '<style>p { color: red; }</style><p>A</p>'],
        ['a <script>', '<p>A</p><script>alert(1)</script>'],
        ['a <meta> and a <title>', '<meta charset="utf-8"><title>Doc</title><p>A</p>'],
        ['a <template>', '<p>A</p><template>hidden</template>'],
        ['a <noscript>', '<p>A</p><noscript>hidden</noscript>'],
    ])('leaves out %s', (_, html) => {
        const editor = createTestEditor('');

        pasteHtml(editor, html, 'A');

        expect(getContent(editor)).toBe('A');
    });

    it('does not turn an element with an event handler into content', () => {
        const editor = createTestEditor('');

        pasteHtml(editor, '<p>A<img src="x.png" onerror="alert(1)"></p>', 'A');

        expect(getContent(editor)).toBe('A');
        expect(getHtml(editor)).not.toContain('onerror');
        expect(getHtml(editor)).not.toContain('<img');
    });
});

describe('registerPaste with links allowed (default)', () => {
    it('keeps a safe pasted link and forces the new-tab attributes', () => {
        const editor = createTestEditor('');

        pasteHtml(
            editor,
            '<p>see <a href="https://example.com" onclick="alert(1)" target="_self">site</a></p>',
            'see site',
        );

        expect(getLinks(editor)).toEqual([{ url: 'https://example.com', ...NEW_TAB, text: 'site' }]);
    });

    it('keeps the formatting inside a pasted link', () => {
        const editor = createTestEditor('');

        pasteHtml(editor, '<p><a href="https://example.com"><b>site</b></a></p>', 'site');

        expect(getLinks(editor)).toEqual([expect.objectContaining({ url: 'https://example.com', text: 'site' })]);
        expect(getTextFormats(editor)).toContainEqual({ text: 'site', bold: true, italic: false });
    });

    it.each([
        ['mailto:', 'mailto:info@example.com'],
        ['tel:', 'tel:+380671234567'],
    ])('keeps a pasted %s link without target="_blank"', (_, href) => {
        const editor = createTestEditor('');

        pasteHtml(editor, `<p><a href="${href}">contact</a></p>`, 'contact');

        expect(getLinks(editor)).toEqual([expect.objectContaining({ url: href, target: null, text: 'contact' })]);
    });

    it.each([
        // eslint-disable-next-line no-script-url
        ['javascript:', `<a href="${JAVASCRIPT_URL}">site</a>`],
        ['relative', '<a href="/programs">site</a>'],
        ['data:', '<a href="data:text/html,x">site</a>'],
        ['credentials in the URL', '<a href="https://google.com@evil.com">site</a>'],
        ['mailto: with a query', '<a href="mailto:a@b.com?bcc=c@d.com">site</a>'],
        ['a missing href', '<a>site</a>'],
        ['a blank text', '<a href="https://example.com"> </a>site'],
    ])('turns a pasted link with %s into plain text', (_, html) => {
        const editor = createTestEditor('');

        pasteHtml(editor, `<p>see ${html}</p>`, 'see site');

        expectNoLinks(editor, 'see site');
    });

    it.each([
        ['an https URL', 'https://example.com/page', 'https://example.com/page'],
        ['an http URL', 'http://example.com', 'http://example.com'],
        ['an upper-case scheme', 'HTTPS://Example.com', 'HTTPS://Example.com'],
        ['a www. host', 'www.example.com/page', 'https://www.example.com/page'],
        ['a URL with surrounding whitespace', '  https://example.com \n', 'https://example.com'],
    ])('links the selected text when %s is pasted onto it', (_, pasted, url) => {
        const editor = createTestEditor('read more here', 5, 9);
        const event = createPasteEvent({ 'text/plain': pasted });

        expect(paste(editor, event)).toBe(true);

        expect(event.preventDefault).toHaveBeenCalled();
        expect(getContent(editor)).toBe('read more here');
        expect(getLinks(editor)).toEqual([{ url, ...NEW_TAB, text: 'more' }]);
    });

    it.each([
        ['a mailto: link', 'mailto:info@example.com'],
        ['a tel: link', 'tel:+380671234567'],
    ])('links the selected text without target="_blank" when %s is pasted onto it', (_, url) => {
        const editor = createTestEditor('read more here', 5, 9);
        const event = createPasteEvent({ 'text/plain': url });

        expect(paste(editor, event)).toBe(true);

        expect(event.preventDefault).toHaveBeenCalled();
        expect(getContent(editor)).toBe('read more here');
        expect(getLinks(editor)).toEqual([expect.objectContaining({ url, target: null, text: 'more' })]);
    });

    it('links the selected text when the clipboard also has the URL as HTML', () => {
        const editor = createTestEditor('read more here', 5, 9);

        pasteHtml(editor, '<a href="https://example.com">https://example.com</a>', 'https://example.com');

        expect(getHtml(editor)).toBe(
            '<p>read <a href="https://example.com" target="_blank" rel="noopener noreferrer">more</a> here</p>',
        );
    });

    it('pastes a URL as plain text when the selection is collapsed', () => {
        const editor = createTestEditor('read ');

        pasteText(editor, 'https://example.com');

        expectNoLinks(editor, 'read https://example.com');
    });

    it.each([
        ['several words', 'see example.com'],
        ['a word without a dot or scheme', 'hello'],
        ['a phone number without a scheme', '+380671234567'],
        ['a number with a dot', '1.5'],
        ['an unsafe scheme', JAVASCRIPT_URL],
        ['a relative path', '/programs'],
        ['an abbreviation', 'e.g.'],
        ['a Ukrainian abbreviation', 'т.д.'],
        ['a Ukrainian word with a full stop', 'речення.'],
        ['a word with a full stop', 'end.'],
        ['a file name', 'file.txt'],
        ['a name with a dot', 'Mr.Smith'],
        ['a quantity with a dot', '1.5kg'],
        ['a host without a scheme', 'example.com'],
        ['an email without mailto:', 'info@example.com'],
        ['a www. prefix without a valid host', 'www.'],
        ['an http: scheme without slashes', 'http:example.com'],
        ['a URL with credentials', 'https://google.com@evil.com'],
    ])('replaces the selected text when %s is pasted', (_, pasted) => {
        const editor = createTestEditor('read more here', 5, 9);

        pasteText(editor, pasted);

        expectNoLinks(editor, `read ${pasted} here`);
    });

    it('replaces the selected text with pasted HTML without plain text', () => {
        const editor = createTestEditor('read more here', 5, 9);

        paste(editor, createPasteEvent({ 'text/html': '<b>bold</b>' }));

        expectNoLinks(editor, 'read bold here');
    });

    it('replaces the selected text when the clipboard has no plain-text entry at all', () => {
        const editor = createTestEditor('read more here', 5, 9);
        const event = {
            clipboardData: { getData: (type: string) => (type === 'text/html' ? '<b>bold</b>' : undefined) },
            preventDefault: jest.fn(),
        } as unknown as ClipboardEvent;

        paste(editor, event);

        expectNoLinks(editor, 'read bold here');
    });
});

describe('registerPaste with links not allowed', () => {
    const NO_LINKS = { allowLinks: false };

    it('unwraps a pasted safe link and keeps its text and formatting', () => {
        const editor = createTestEditor('', 0, 0, NO_LINKS);

        pasteHtml(editor, '<p>see <a href="https://example.com"><b>site</b></a></p>', 'see site');

        expectNoLinks(editor, 'see site');
        expect(getTextFormats(editor)).toContainEqual({ text: 'site', bold: true, italic: false });
    });

    it.each([
        ['https:', 'https://example.com'],
        ['mailto:', 'mailto:info@example.com'],
        ['tel:', 'tel:+380671234567'],
    ])('unwraps a pasted %s link', (_, href) => {
        const editor = createTestEditor('', 0, 0, NO_LINKS);

        pasteHtml(editor, `<p><a href="${href}">contact</a></p>`, 'contact');

        expectNoLinks(editor, 'contact');
    });

    it('does not link the selected text when a URL is pasted onto it', () => {
        const editor = createTestEditor('read more here', 5, 9, NO_LINKS);

        pasteText(editor, 'https://example.com');

        expectNoLinks(editor, 'read https://example.com here');
    });

    it('still pastes the structure and the formatting of the HTML', () => {
        const editor = createTestEditor('', 0, 0, NO_LINKS);

        pasteHtml(editor, '<div><b>a</b></div><div>b</div>', 'a\nb');

        expect(getContent(editor)).toBe('a\nb');
        expect(getTextFormats(editor)).toContainEqual({ text: 'a', bold: true, italic: false });
    });
});

describe('PastePlugin', () => {
    let editor: LexicalEditor;

    const CaptureEditor = () => {
        [editor] = useLexicalComposerContext();
        return null;
    };

    const renderPlugin = (props: PastePluginOptions = {}) =>
        render(
            <LexicalComposer initialConfig={{ namespace: 'test', nodes: [LinkNode], onError: throwError }}>
                <CaptureEditor />
                <PastePlugin {...props} />
            </LexicalComposer>,
        );

    it('renders nothing inside a Lexical composer', () => {
        const { container } = renderPlugin();

        expect(container).toBeEmptyDOMElement();
    });

    it('keeps links by default', () => {
        renderPlugin();
        setupContent(editor, '');

        pasteHtml(editor, '<p><a href="https://example.com">site</a></p>', 'site');

        expect(getLinks(editor)).toHaveLength(1);
    });

    it('unwraps links when allowLinks is false', () => {
        renderPlugin({ allowLinks: false });
        setupContent(editor, '');

        pasteHtml(editor, '<p><a href="https://example.com">site</a></p>', 'site');

        expectNoLinks(editor, 'site');
    });

    it('re-registers the paste handler when allowLinks changes', () => {
        const { rerender } = renderPlugin({ allowLinks: true });
        setupContent(editor, '');

        rerender(
            <LexicalComposer initialConfig={{ namespace: 'test', nodes: [LinkNode], onError: throwError }}>
                <CaptureEditor />
                <PastePlugin allowLinks={false} />
            </LexicalComposer>,
        );
        pasteHtml(editor, '<p><a href="https://example.com">site</a></p>', 'site');

        expect(getLinks(editor)).toEqual([]);
    });
});
