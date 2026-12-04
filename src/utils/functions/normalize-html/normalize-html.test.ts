import { $generateHtmlFromNodes, $generateNodesFromDOM } from '@lexical/html';
import { LinkNode } from '@lexical/link';
import { $getRoot, $insertNodes, createEditor } from 'lexical';
import { registerSpaceNormalization } from '@/components/admin/rich-text-input/plugins/SpaceNormalizationPlugin';
import { sanitizeHtml } from '@/components/admin/rich-text-input/plugins/htmlSanitizer';
import { normalizeHtml, normalizeRichTextHtmlForComparison } from './normalize-html';

// Loads stored HTML the way RichTextInput does and returns what OnChangePlugin would emit.
const getEditorHtml = (html: string): string => {
    const editor = createEditor({
        nodes: [LinkNode],
        onError: (error) => {
            throw error;
        },
    });
    editor.update(
        () => {
            const dom = new DOMParser().parseFromString(html, 'text/html');
            $getRoot().clear();
            $insertNodes($generateNodesFromDOM(editor, dom));
        },
        { discrete: true },
    );
    registerSpaceNormalization(editor);
    editor.update(() => {}, { discrete: true });

    return editor.getEditorState().read(() => sanitizeHtml($generateHtmlFromNodes(editor)));
};

describe('normalizeHtml', () => {
    it('returns the same string for plain text', () => {
        expect(normalizeHtml('Hello World')).toBe('Hello World');
    });

    it('returns the same string for clean single paragraph', () => {
        expect(normalizeHtml('<p>Text</p>')).toBe('<p>Text</p>');
    });

    it('trims trailing spaces before closing p tag', () => {
        expect(normalizeHtml('<p>Text  </p>')).toBe('<p>Text</p>');
    });

    it('trims trailing spaces for multiple paragraphs', () => {
        const input = '<p>First   </p><p>Second   </p>';
        const output = '<p>First</p><p>Second</p>';
        expect(normalizeHtml(input)).toBe(output);
    });

    it('returns empty string for empty input', () => {
        expect(normalizeHtml('')).toBe('');
    });

    it('returns empty string for whitespace-only input', () => {
        expect(normalizeHtml('   ')).toBe('');
    });

    it('keeps content between paragraphs intact', () => {
        const input = '<p>First   </p>\n  <p>Second   </p>';
        const output = '<p>First</p>\n  <p>Second</p>';
        expect(normalizeHtml(input)).toBe(output);
    });

    it('trims spaces after inline tags before closing p', () => {
        const input = '<p><strong>Bold</strong>   </p>';
        const output = '<p><strong>Bold</strong></p>';
        expect(normalizeHtml(input)).toBe(output);
    });

    it('preserves spaces between text and inline tags', () => {
        const input = '<p>Text <em>Italic</em> more</p>';
        expect(normalizeHtml(input)).toBe(input);
    });

    it('trims spaces after text with inline tags', () => {
        const input = '<p>Text <strong>Bold</strong>   </p>';
        const output = '<p>Text <strong>Bold</strong></p>';
        expect(normalizeHtml(input)).toBe(output);
    });

    it('trims nbsp symbols after text', () => {
        const input = '<p>Text &nbsp;</p>';
        const output = '<p>Text</p>';
        expect(normalizeHtml(input)).toBe(output);
    });

    it('trims whitespace characters wrapped in text formatting elements', () => {
        const input = '<p>Text <strong>   </strong></p>';
        const output = '<p>Text</p>';
        expect(normalizeHtml(input)).toBe(output);
    });

    it('preserves attributes during basic normalization', () => {
        const input = '<p class="editor-paragraph" style="margin: 0">Text</p>';
        expect(normalizeHtml(input)).toBe(input);
    });

    it('preserves spans during basic normalization', () => {
        const input = '<p><span>Text <strong>Bold</strong></span></p>';
        expect(normalizeHtml(input)).toBe(input);
    });

    it('preserves nested bold and italic tags during basic normalization', () => {
        const input = '<p><b><strong>Bold</strong></b> and <i><em>italic</em></i></p>';
        expect(normalizeHtml(input)).toBe(input);
    });

    it('normalizes plain text and equivalent rich text paragraphs the same for rich text comparison', () => {
        expect(normalizeRichTextHtmlForComparison('Text')).toBe('<p>Text</p>');
        expect(normalizeRichTextHtmlForComparison('<p class="editor">Text </p>')).toBe('<p>Text</p>');
    });

    it('removes editor-only wrappers for rich text comparison', () => {
        const input = '<p><span>Text <b><strong>Bold</strong></b> and <i><em>italic</em></i></span></p>';
        expect(normalizeRichTextHtmlForComparison(input)).toBe('<p>Text <strong>Bold</strong> and <em>italic</em></p>');
    });

    it('keeps nbsp and leading spaces for rich text comparison by default', () => {
        expect(normalizeRichTextHtmlForComparison('<p>A,&nbsp;b</p>')).not.toBe(
            normalizeRichTextHtmlForComparison('<p>A, b</p>'),
        );
    });

    it.each([
        ['nbsp between words', '<p>Учасники/ці,&nbsp;які вірять</p>'],
        ['leading nbsp', '<p>&nbsp;Партнери</p>'],
        ['leading space and nbsp', '<p> &nbsp;Благодійники/ці</p>'],
        ['repeated spaces', '<p>A &nbsp; &nbsp;b</p>'],
        ['space repeated across formatting', '<p>A <strong>&nbsp;B</strong></p>'],
        ['field-leading space split across formatting', '<p>&nbsp;<strong>&nbsp;Партнери</strong></p>'],
        ['formatting that only wraps a space', '<p>A <strong>&nbsp;</strong>B</p>'],
        ['leading nbsp in a later paragraph', '<p>A</p><p>&nbsp;B</p>'],
        ['leading nbsp after a line break', '<p>A<br>&nbsp;B</p>'],
        ['leading nbsp after an initial line break', '<p><br>&nbsp;B</p>'],
        ['formatting that only wraps a space between words', '<p>A<strong>&nbsp;</strong>B</p>'],
        ['a whitespace-only paragraph', '<p>A</p><p>&nbsp;&nbsp;</p><p>B</p>'],
        ['a paragraph with only a line break', '<p>A</p><p><br></p><p>B</p>'],
        ['a leading empty paragraph', '<p></p><p>&nbsp;B</p>'],
        ['indented HTML source', '<p>\n  <strong>A</strong>\n</p>\n<p>\n  B <em>C</em>\n</p>'],
        ['a source newline between formatted words', '<p><strong>A</strong>\n<em>B</em></p>'],
        ['a space between adjacent links', '<p><a href="https://a.com">x</a> <a href="https://b.com">y</a></p>'],
        ['a double space from text into a link', '<p>word <a href="https://a.com">&nbsp;link</a></p>'],
        ['a double space from a link into text', '<p><a href="https://a.com">link </a>&nbsp;word</p>'],
        ['a double space between links', '<p><a href="https://a.com">a </a><a href="https://b.com">&nbsp;b</a></p>'],
        ['a link at the start of the field', '<p><a href="https://a.com">&nbsp;link</a> text</p>'],
        ['a link that only wraps a space', '<p>A<a href="https://a.com">&nbsp;</a>B</p>'],
        ['a leading space in a link after a line break', '<p>A<br><a href="https://a.com">&nbsp;B</a></p>'],
    ])('matches what the editor makes of %s when collapsing spaces', (_, stored) => {
        expect(normalizeRichTextHtmlForComparison(stored, { collapseSpaces: true })).toBe(
            normalizeRichTextHtmlForComparison(getEditorHtml(stored), { collapseSpaces: true }),
        );
    });

    it('keeps a leading space in a later paragraph, as the editor does', () => {
        expect(normalizeRichTextHtmlForComparison('<p>A</p><p>&nbsp;B</p>', { collapseSpaces: true })).not.toBe(
            normalizeRichTextHtmlForComparison('<p>A</p><p>B</p>', { collapseSpaces: true }),
        );
    });

    it('keeps a leading space after an initial line break, as the editor does', () => {
        expect(normalizeRichTextHtmlForComparison('<p><br>&nbsp;B</p>', { collapseSpaces: true })).not.toBe(
            normalizeRichTextHtmlForComparison('<p><br>B</p>', { collapseSpaces: true }),
        );
    });

    it.each([
        ['div', '<div>A</div><div>&nbsp;B</div>', '<div>A</div><div>B</div>'],
        ['list item', '<ul><li>A</li><li>&nbsp;B</li></ul>', '<ul><li>A</li><li>B</li></ul>'],
        ['heading', '<h2>A </h2><h2>&nbsp;B</h2>', '<h2>A </h2><h2>B</h2>'],
    ])('keeps a leading space after a %s boundary, as the editor does', (_, withSpace, withoutSpace) => {
        expect(normalizeRichTextHtmlForComparison(withSpace, { collapseSpaces: true })).not.toBe(
            normalizeRichTextHtmlForComparison(withoutSpace, { collapseSpaces: true }),
        );
    });

    it('strips a leading space from the first text inside nested blocks', () => {
        expect(normalizeRichTextHtmlForComparison('<ul><li>&nbsp;B</li></ul>', { collapseSpaces: true })).toBe(
            '<ul><li>B</li></ul>',
        );
    });

    it('preserves word boundaries when normalizing spaces', () => {
        expect(normalizeRichTextHtmlForComparison('<p>A b</p>', { collapseSpaces: true })).not.toBe(
            normalizeRichTextHtmlForComparison('<p>Ab</p>', { collapseSpaces: true }),
        );
    });

    it.each([false, true])('keeps the space between formatted words (collapseSpaces: %s)', (collapseSpaces) => {
        expect(normalizeRichTextHtmlForComparison('<p><strong>A</strong> <em>B</em></p>', { collapseSpaces })).not.toBe(
            normalizeRichTextHtmlForComparison('<p><strong>A</strong><em>B</em></p>', { collapseSpaces }),
        );
    });

    it.each([false, true])('keeps the space between adjacent links (collapseSpaces: %s)', (collapseSpaces) => {
        const withSpace = '<p><a href="https://a.com">x</a> <a href="https://b.com">y</a></p>';

        expect(normalizeRichTextHtmlForComparison(withSpace, { collapseSpaces })).toBe(withSpace);
    });

    it('collapses a double space across a link boundary', () => {
        expect(
            normalizeRichTextHtmlForComparison('<p>word <a href="https://a.com">&nbsp;link</a></p>', {
                collapseSpaces: true,
            }),
        ).toBe('<p>word <a href="https://a.com">link</a></p>');
    });

    it('keeps the whitespace around a link in formatted HTML source', () => {
        expect(normalizeRichTextHtmlForComparison('<p>\n  Go <a href="https://a.com">here</a>\n  now\n</p>')).toBe(
            '<p>Go <a href="https://a.com">here</a> now</p>',
        );
    });

    it('ignores the target and rel that the editor always sets on links', () => {
        expect(
            normalizeRichTextHtmlForComparison(
                '<p><a href="https://a.com" target="_blank" rel="noopener noreferrer">x</a></p>',
            ),
        ).toBe(normalizeRichTextHtmlForComparison('<p><a href="https://a.com">x</a></p>'));
    });

    it('keeps different link addresses distinct', () => {
        expect(normalizeRichTextHtmlForComparison('<p><a href="https://a.com">x</a></p>')).not.toBe(
            normalizeRichTextHtmlForComparison('<p><a href="https://b.com">x</a></p>'),
        );
    });

    it('replaces a blank link with its text', () => {
        expect(normalizeRichTextHtmlForComparison('<p>A<a href="https://a.com"> </a>B</p>')).toBe('<p>A B</p>');
    });

    it('ignores whitespace between paragraphs for rich text comparison', () => {
        expect(normalizeRichTextHtmlForComparison('<p>A</p>\n  <p>B</p>')).toBe('<p>A</p><p>B</p>');
        expect(normalizeRichTextHtmlForComparison('<p>A</p> <p>B</p>')).toBe('<p>A</p><p>B</p>');
    });

    it('collapses whitespace from formatted HTML source for rich text comparison', () => {
        expect(normalizeRichTextHtmlForComparison('<p>\n  <strong>A</strong>\n</p>\n<p>\n  B <em>C</em>\n</p>')).toBe(
            '<p><strong>A</strong></p><p>B <em>C</em></p>',
        );
        expect(normalizeRichTextHtmlForComparison('<p><strong>A</strong>\n<em>B</em></p>')).toBe(
            '<p><strong>A</strong> <em>B</em></p>',
        );
    });

    it('treats a field of blank paragraphs as empty for rich text comparison', () => {
        expect(normalizeRichTextHtmlForComparison('<p><br></p><p>&nbsp;</p>')).toBe('');
    });

    it('preserves formatting differences for rich text comparison', () => {
        expect(normalizeRichTextHtmlForComparison('<p><strong>Text</strong></p>')).not.toBe(
            normalizeRichTextHtmlForComparison('<p><em>Text</em></p>'),
        );
    });

    it('ignores trailing whitespace in paragraphs by default', () => {
        expect(normalizeRichTextHtmlForComparison('<p>abc </p>')).toBe(
            normalizeRichTextHtmlForComparison('<p>abc</p>'),
        );
        expect(normalizeRichTextHtmlForComparison('<p><strong>abc </strong></p>')).toBe('<p><strong>abc</strong></p>');
    });

    describe('with keepTrailingWhitespace', () => {
        const normalize = (html: string) => normalizeRichTextHtmlForComparison(html, { keepTrailingWhitespace: true });

        it('keeps trailing whitespace in paragraphs and formatting', () => {
            expect(normalize('<p>abc </p>')).toBe('<p>abc </p>');
            expect(normalize('<p>abc </p>')).not.toBe(normalize('<p>abc</p>'));
            expect(normalize('<p><strong>abc </strong></p>')).toBe('<p><strong>abc </strong></p>');
            expect(normalize('abc ')).toBe('<p>abc </p>');
        });

        it('still applies the other comparison rules', () => {
            expect(normalize('<p class="x">A</p>\n  <p>B</p>')).toBe('<p>A</p><p>B</p>');
            expect(normalize('<p><br></p>')).toBe('');
            expect(normalize('')).toBe('');
        });
    });
});
