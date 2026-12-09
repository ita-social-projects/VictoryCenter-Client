import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ALLOW_LINKS_BY_DEFAULT } from '@/utils/functions/rich-text-policy/rich-text-policy';
import { InitialValuePlugin, InitialValuePluginProps } from './InitialValuePlugin';

const mockUpdate = jest.fn();
const mockGetEditorState = jest.fn();
const mockEditor = {
    update: mockUpdate,
    getEditorState: mockGetEditorState,
};

const mockGetRoot = jest.fn();
const mockInsertNodes = jest.fn();
const mockGenerateNodesFromDOM = jest.fn();
const mockGenerateHtmlFromNodes = jest.fn();
const mockSanitizeHtml = jest.fn();
const mockParseFromString = jest.fn();

jest.mock('@lexical/react/LexicalComposerContext', () => ({
    useLexicalComposerContext: () => [mockEditor],
}));

jest.mock('lexical', () => ({
    $getRoot: () => mockGetRoot(),
    $insertNodes: (nodes: any) => mockInsertNodes(nodes),
}));

jest.mock('@lexical/html', () => ({
    $generateNodesFromDOM: (editor: any, dom: any) => mockGenerateNodesFromDOM(editor, dom),
    $generateHtmlFromNodes: (editor: any) => mockGenerateHtmlFromNodes(editor),
}));

jest.mock('./htmlSanitizer', () => ({
    sanitizeHtml: (html: string, options?: { allowLinks?: boolean }) => mockSanitizeHtml(html, options),
}));

type PluginProps = Partial<Omit<InitialValuePluginProps, 'value'>>;

const EXTERNAL_VALUE_TAG = { tag: 'external-value' };

/**
 * Renders the plugin the way RichTextInput does: `lastEmittedValue` starts as the initial value.
 * `rerenderWith(value, editorHtml)` sets what the editor currently shows, then passes the new value.
 */
const renderPlugin = (initialValue: string, props: PluginProps = {}) => {
    const lastEmittedValue = props.lastEmittedValue ?? { current: initialValue };
    const element = (value: string) => (
        <InitialValuePlugin value={value} {...props} lastEmittedValue={lastEmittedValue} />
    );
    const { container, rerender } = render(element(initialValue));

    const rerenderWith = (value: string, editorHtml?: string) => {
        if (editorHtml !== undefined) mockGenerateHtmlFromNodes.mockReturnValue(editorHtml);
        rerender(element(value));
    };

    return { container, lastEmittedValue, rerenderWith };
};

/** An external change: the editor shows `editorHtml` (the initial value by default) and the value becomes `next`. */
const changeValue = (initial: string, next: string, editorHtml = initial, props: PluginProps = {}) => {
    const view = renderPlugin(initial, props);
    view.rerenderWith(next, editorHtml);
    return view;
};

const runUpdateCallback = (call = 0) => mockUpdate.mock.calls[call][0]();

const expectExternalUpdates = (times: number) => {
    expect(mockUpdate).toHaveBeenCalledTimes(times);
    for (let call = 1; call <= times; call++) {
        expect(mockUpdate).toHaveBeenNthCalledWith(call, expect.any(Function), EXTERNAL_VALUE_TAG);
    }
};

const expectNoUpdate = () => expect(mockUpdate).not.toHaveBeenCalled();

/** The editor is reloaded, and the new HTML is what gets parsed. */
const expectReloadedWith = (html: string) => {
    expectExternalUpdates(1);
    runUpdateCallback();
    expect(mockParseFromString).toHaveBeenCalledWith(html, 'text/html');
};

describe('InitialValuePlugin', () => {
    beforeEach(() => {
        jest.clearAllMocks();

        mockGetRoot.mockReturnValue({ clear: jest.fn() });
        mockGenerateNodesFromDOM.mockReturnValue([{ type: 'paragraph' }]);
        mockGenerateHtmlFromNodes.mockReturnValue('<p></p>');
        mockSanitizeHtml.mockImplementation((html: string) => html);
        mockGetEditorState.mockReturnValue({
            read: (callback: () => any) => callback(),
        });

        mockParseFromString.mockImplementation((value: string) => {
            const parsedDocument = window.document.implementation.createHTMLDocument('');
            parsedDocument.body.innerHTML = value;
            return parsedDocument;
        });

        global.DOMParser = jest.fn().mockImplementation(() => ({
            parseFromString: mockParseFromString,
        })) as any;
    });

    describe('initial render', () => {
        it('renders without crashing', () => {
            const { container } = renderPlugin('');

            expect(container).toBeEmptyDOMElement();
        });

        it.each([
            ['content', '<p>Initial content</p>'],
            ['an empty value', ''],
        ])('does not call editor.update on initial render with %s', (_, value) => {
            renderPlugin(value);

            expectNoUpdate();
        });
    });

    describe('external value changes', () => {
        it('updates the editor with the external-value tag when the value changes to different content', () => {
            changeValue('<p>First</p>', '<p>Second</p>');

            expectExternalUpdates(1);
        });

        it('updates the editor for consecutive external value changes', () => {
            const { rerenderWith } = renderPlugin('<p>First</p>');

            rerenderWith('<p>Second</p>', '<p>First</p>');
            rerenderWith('<p>Third</p>', '<p>Second</p>');

            expectExternalUpdates(2);
        });

        it('resets the editor to the new value', () => {
            changeValue('<p>Original</p>', '<p>Updated externally</p>');
            expectExternalUpdates(1);

            runUpdateCallback();

            expect(mockGetRoot).toHaveBeenCalled();
            expect(mockInsertNodes).toHaveBeenCalled();
        });

        it('parses a fallback paragraph when the sanitized next HTML is empty', () => {
            mockSanitizeHtml.mockImplementation((html: string) => (html.includes('<script>') ? '' : html));

            changeValue('<p>Original</p>', '<script>alert(1)</script>');

            expectReloadedWith('<p></p>');
        });
    });

    describe('no reload when nothing changed', () => {
        it('does not update when the value remains the same', () => {
            const { rerenderWith } = renderPlugin('<p>Same content</p>');

            rerenderWith('<p>Same content</p>');

            expectNoUpdate();
        });

        it('does not update when the sanitized current and next HTML are the same', () => {
            mockSanitizeHtml.mockImplementation((html: string) =>
                html.replace(' class="current"', '').replace(' data-editor="true"', ''),
            );

            changeValue('<p>Content</p>', '<p data-editor="true">Content</p>', '<p class="current">Content</p>');

            expectNoUpdate();
        });

        it.each([
            ['whitespace between blocks', '<p>First</p> <p>Second</p>', '<p>First</p><p>Second</p>'],
            ['formatting newlines between blocks', '<p>First</p><p>Second</p>', '<p>First</p>\n    <p>Second</p>\n'],
        ])('ignores %s when comparing', (_, editorHtml, nextValue) => {
            changeValue('<p>First</p><p>Second</p>', nextValue, editorHtml);

            expectNoUpdate();
        });

        it('does not reload the editor when the value is the trailing space the editor already shows', () => {
            const { lastEmittedValue } = changeValue('<p>abc</p>', '<p>abc </p>', '<p>abc </p>');

            expectNoUpdate();

            expect(lastEmittedValue.current).toBe('<p>abc </p>');
        });

        it.each([
            ['links', '<p><a href="https://a.com">A</a> <a href="https://b.com">B</a></p>'],
            ['bold and italic text', '<p><strong>A</strong> <em>B</em></p>'],
        ])('does not reload the editor when the space between adjacent %s is unchanged', (_, html) => {
            changeValue('<p>Other</p>', html, html);

            expectNoUpdate();
        });
    });

    describe('whitespace is meaningful', () => {
        it.each([
            [
                'links',
                '<p><a href="https://a.com">A</a><a href="https://b.com">B</a></p>',
                '<p><a href="https://a.com">A</a> <a href="https://b.com">B</a></p>',
            ],
            ['bold and italic text', '<p><strong>A</strong><em>B</em></p>', '<p><strong>A</strong> <em>B</em></p>'],
        ])('keeps the space between adjacent %s when comparing and loading', (_, currentHtml, nextHtml) => {
            changeValue(currentHtml, nextHtml);

            expectReloadedWith(nextHtml);
        });

        it.each([
            ['a paragraph', '<p>abc </p>', '<p>abc</p>'],
            ['formatted text', '<p><strong>abc </strong></p>', '<p><strong>abc</strong></p>'],
            ['the field', '<p>abc</p><p>def </p>', '<p>abc</p><p>def</p>'],
        ])('reloads the editor when only the trailing space of %s differs', (_, currentHtml, nextHtml) => {
            changeValue(currentHtml, nextHtml);

            expectReloadedWith(nextHtml);
        });
    });

    describe('allowLinks', () => {
        const getSanitizeOptions = () => mockSanitizeHtml.mock.calls.map(([, options]) => options);

        it('sanitizes the current and the next HTML with the default policy', () => {
            changeValue('<p>First</p>', '<p>Second</p>');

            expect(getSanitizeOptions().length).toBeGreaterThan(0);
            getSanitizeOptions().forEach((options) => expect(options).toEqual({ allowLinks: ALLOW_LINKS_BY_DEFAULT }));
        });

        it.each([true, false])('passes allowLinks=%s to every sanitizing call', (allowLinks) => {
            changeValue('<p>First</p>', '<p>Second</p>', '<p>First</p>', { allowLinks });

            expect(getSanitizeOptions().length).toBeGreaterThan(0);
            getSanitizeOptions().forEach((options) => expect(options).toEqual({ allowLinks }));
        });
    });

    describe('lastEmittedValue', () => {
        it('skips generating, sanitizing and updating when the value is what the editor itself emitted', () => {
            const { lastEmittedValue, rerenderWith } = renderPlugin('<p>a</p>');

            lastEmittedValue.current = '<p>ab</p>';
            rerenderWith('<p>ab</p>');

            expect(mockGenerateHtmlFromNodes).not.toHaveBeenCalled();
            expect(mockSanitizeHtml).not.toHaveBeenCalled();
            expectNoUpdate();
        });

        it('still reloads the editor when the value differs from what the editor emitted', () => {
            const { lastEmittedValue, rerenderWith } = renderPlugin('<p>a</p>');

            lastEmittedValue.current = '<p>ab</p>';
            rerenderWith('<p>reset</p>', '<p>ab</p>');

            expectReloadedWith('<p>reset</p>');
        });

        it('reloads on a later external reset to the value from before the typing', () => {
            const { lastEmittedValue, rerenderWith } = renderPlugin('<p>a</p>');

            lastEmittedValue.current = '<p>ab</p>';
            rerenderWith('<p>ab</p>');
            expectNoUpdate();

            // A form reset puts the old value back while the editor shows the typed one.
            rerenderWith('<p>a</p>', '<p>ab</p>');

            expectReloadedWith('<p>a</p>');
        });
    });

    it('reloads when the value returns to the last typed value after an external change', () => {
        const { lastEmittedValue, rerenderWith } = renderPlugin('<p>a</p>');

        lastEmittedValue.current = '<p>X</p>';
        rerenderWith('<p>X</p>');
        rerenderWith('<p>V</p>', '<p>X</p>');
        expect(lastEmittedValue.current).toBe('<p>V</p>');

        rerenderWith('<p>X</p>', '<p>V</p>');

        expectExternalUpdates(2);
    });
});
