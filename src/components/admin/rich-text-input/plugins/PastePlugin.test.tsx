import { render } from '@testing-library/react';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { $generateHtmlFromNodes } from '@lexical/html';
import { $isLinkNode, LinkNode } from '@lexical/link';
import {
    $createParagraphNode,
    $createTextNode,
    $getRoot,
    $isTextNode,
    createEditor,
    LexicalEditor,
    PASTE_COMMAND,
    TextNode,
} from 'lexical';
import { $getRichTextContent } from '@/utils/functions/rich-text-content/rich-text-content';
import { PastePlugin, registerPaste } from './PastePlugin';

const throwError = (error: Error) => {
    throw error;
};

const createTestEditor = (text: string, anchorOffset = text.length, focusOffset = anchorOffset) => {
    const editor = createEditor({ nodes: [LinkNode], onError: throwError });
    registerPaste(editor);
    editor.update(
        () => {
            const textNode = $createTextNode(text);
            $getRoot().append($createParagraphNode().append(textNode));
            textNode.select(anchorOffset, focusOffset);
        },
        { discrete: true },
    );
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

const read = <T,>(editor: LexicalEditor, fn: () => T) => editor.getEditorState().read(fn);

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

const getParagraphCount = (editor: LexicalEditor) => read(editor, () => $getRoot().getChildrenSize());

describe('registerPaste', () => {
    it('pastes the lines of a plain text as line breaks in the current paragraph', () => {
        const editor = createTestEditor('abc');

        paste(editor, createPasteEvent({ 'text/plain': 'de\r\nfg' }));

        expect(read(editor, $getRichTextContent)).toBe('abcde\nfg');
        expect(getParagraphCount(editor)).toBe(1);
    });

    it('pastes HTML paragraphs as line breaks and keeps their formatting', () => {
        const editor = createTestEditor('abc');

        paste(editor, createPasteEvent({ 'text/html': '<p>de</p><p><b>fg</b></p>', 'text/plain': 'de\n\nfg' }));

        expect(read(editor, $getRichTextContent)).toBe('abcde\nfg');
        expect(getParagraphCount(editor)).toBe(1);
        expect(
            read(editor, () =>
                $getRoot()
                    .getAllTextNodes()
                    .some(
                        (node: TextNode) =>
                            $isTextNode(node) && node.getTextContent() === 'fg' && node.hasFormat('bold'),
                    ),
            ),
        ).toBe(true);
    });

    it('drops an empty pasted paragraph during sanitization', () => {
        const editor = createTestEditor('');

        paste(editor, createPasteEvent({ 'text/html': '<p>a</p><p></p><p>b</p>', 'text/plain': 'a\n\nb' }));

        expect(read(editor, $getRichTextContent)).toBe('a\nb');
    });

    it('pastes the plain text when the HTML is the same text', () => {
        const editor = createTestEditor('');

        paste(editor, createPasteEvent({ 'text/html': 'a\nb', 'text/plain': 'a\nb' }));

        expect(read(editor, $getRichTextContent)).toBe('a\nb');
    });

    it('leaves the paste to Lexical when there is no text in the clipboard', () => {
        const editor = createTestEditor('abc');
        const event = createPasteEvent({});

        expect(paste(editor, event)).toBe(false);
        expect(event.preventDefault).not.toHaveBeenCalled();
        expect(read(editor, $getRichTextContent)).toBe('abc');
    });
});

describe('registerPaste with links', () => {
    it('keeps a safe pasted link and forces the new-tab attributes', () => {
        const editor = createTestEditor('');

        paste(
            editor,
            createPasteEvent({
                'text/html': '<p>see <a href="https://example.com" onclick="alert(1)" target="_self">site</a></p>',
                'text/plain': 'see site',
            }),
        );

        expect(getLinks(editor)).toEqual([
            { url: 'https://example.com', target: '_blank', rel: 'noopener noreferrer', text: 'site' },
        ]);
    });

    /* eslint-disable no-script-url -- verifies script URLs are rejected */
    it.each([
        ['javascript:', '<a href="javascript:alert(1)">site</a>'],
        ['relative', '<a href="/programs">site</a>'],
        ['data:', '<a href="data:text/html,x">site</a>'],
    ])('turns a pasted %s link into plain text', (_, html) => {
        const editor = createTestEditor('');

        paste(editor, createPasteEvent({ 'text/html': `<p>see ${html}</p>`, 'text/plain': 'see site' }));

        expect(getLinks(editor)).toEqual([]);
        expect(read(editor, $getRichTextContent)).toBe('see site');
    });
    /* eslint-enable no-script-url */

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
        expect(read(editor, $getRichTextContent)).toBe('read more here');
        expect(getLinks(editor)).toEqual([{ url, target: '_blank', rel: 'noopener noreferrer', text: 'more' }]);
    });

    it.each([
        ['a mailto: link', 'mailto:info@example.com'],
        ['a tel: link', 'tel:+380671234567'],
    ])('links the selected text without target="_blank" when %s is pasted onto it', (_, url) => {
        const editor = createTestEditor('read more here', 5, 9);
        const event = createPasteEvent({ 'text/plain': url });

        expect(paste(editor, event)).toBe(true);

        expect(event.preventDefault).toHaveBeenCalled();
        expect(read(editor, $getRichTextContent)).toBe('read more here');
        expect(getLinks(editor)).toEqual([expect.objectContaining({ url, target: null, text: 'more' })]);
    });

    it('links the selected text when the clipboard also has the URL as HTML', () => {
        const editor = createTestEditor('read more here', 5, 9);

        paste(
            editor,
            createPasteEvent({
                'text/html': '<a href="https://example.com">https://example.com</a>',
                'text/plain': 'https://example.com',
            }),
        );

        expect(getHtml(editor)).toBe(
            '<p>read <a href="https://example.com" target="_blank" rel="noopener noreferrer">more</a> here</p>',
        );
    });

    it('pastes a URL as plain text when the selection is collapsed', () => {
        const editor = createTestEditor('read ');

        paste(editor, createPasteEvent({ 'text/plain': 'https://example.com' }));

        expect(getLinks(editor)).toEqual([]);
        expect(read(editor, $getRichTextContent)).toBe('read https://example.com');
    });

    /* eslint-disable no-script-url -- verifies script URLs are rejected */
    it.each([
        ['several words', 'see example.com'],
        ['a word without a dot or scheme', 'hello'],
        ['a phone number without a scheme', '+380671234567'],
        ['a number with a dot', '1.5'],
        ['an unsafe scheme', 'javascript:alert(1)'],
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
    ])('replaces the selected text when %s is pasted', (_, pasted) => {
        const editor = createTestEditor('read more here', 5, 9);

        paste(editor, createPasteEvent({ 'text/plain': pasted }));

        expect(getLinks(editor)).toEqual([]);
        expect(read(editor, $getRichTextContent)).toBe(`read ${pasted} here`);
    });
    /* eslint-enable no-script-url */

    it('replaces the selected text with pasted HTML without plain text', () => {
        const editor = createTestEditor('read more here', 5, 9);

        paste(editor, createPasteEvent({ 'text/html': '<b>bold</b>' }));

        expect(getLinks(editor)).toEqual([]);
        expect(read(editor, $getRichTextContent)).toBe('read bold here');
    });

    it('replaces the selected text when the clipboard has no plain-text entry at all', () => {
        const editor = createTestEditor('read more here', 5, 9);
        const event = {
            clipboardData: { getData: (type: string) => (type === 'text/html' ? '<b>bold</b>' : undefined) },
            preventDefault: jest.fn(),
        } as unknown as ClipboardEvent;

        paste(editor, event);

        expect(getLinks(editor)).toEqual([]);
        expect(read(editor, $getRichTextContent)).toBe('read bold here');
    });
});

describe('PastePlugin', () => {
    it('renders nothing inside a Lexical composer', () => {
        const { container } = render(
            <LexicalComposer initialConfig={{ namespace: 'test', onError: throwError }}>
                <PastePlugin />
            </LexicalComposer>,
        );

        expect(container).toBeEmptyDOMElement();
    });
});
