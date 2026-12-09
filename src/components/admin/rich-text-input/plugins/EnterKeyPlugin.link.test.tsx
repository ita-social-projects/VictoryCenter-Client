import { render } from '@testing-library/react';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $createLinkNode, LinkNode } from '@lexical/link';
import { $generateHtmlFromNodes } from '@lexical/html';
import {
    $createParagraphNode,
    $createTextNode,
    $getRoot,
    $getSelection,
    $isRangeSelection,
    INSERT_PARAGRAPH_COMMAND,
    KEY_ENTER_COMMAND,
    LexicalEditor,
    TextNode,
} from 'lexical';
import { EnterKeyPlugin } from './EnterKeyPlugin';

// Regression tests with a real editor: Lexical splits a link around an inserted line break,
// so Enter never leaves a <br> inside an <a>.

const throwError = (error: Error) => {
    throw error;
};

let editor: LexicalEditor;

const CaptureEditor = () => {
    [editor] = useLexicalComposerContext();
    return null;
};

const LINK = '<a href="https://example.com">';

const update = (fn: () => void) => editor.update(fn, { discrete: true });

/** Builds "before <a>link</a>[ after]" and places the selection with `select`. */
const setContent = (select: (text: { before: TextNode; link: TextNode }) => void, withTextAfter = true) =>
    update(() => {
        const before = $createTextNode('before ');
        const link = $createTextNode('link');
        const paragraph = $createParagraphNode().append(before, $createLinkNode('https://example.com').append(link));
        if (withTextAfter) paragraph.append($createTextNode(' after'));
        $getRoot().clear().append(paragraph);
        select({ before, link });
    });

const pressEnter = () =>
    update(() => {
        editor.dispatchCommand(KEY_ENTER_COMMAND, new KeyboardEvent('keydown', { key: 'Enter' }));
    });

const getHtml = () =>
    editor
        .getEditorState()
        .read(() => $generateHtmlFromNodes(editor))
        .replace(/ (class|style|dir|rel|target)="[^"]*"/g, '')
        .replace(/<\/?span>/g, '');

const getCaretText = () =>
    editor.getEditorState().read(() => {
        const selection = $getSelection();
        return $isRangeSelection(selection) ? selection.anchor.getNode().getTextContent() : null;
    });

const renderEditor = () =>
    render(
        <LexicalComposer initialConfig={{ namespace: 'test', nodes: [LinkNode], onError: throwError }}>
            <CaptureEditor />
            <EnterKeyPlugin />
        </LexicalComposer>,
    );

describe('EnterKeyPlugin with links', () => {
    it('puts the line break after the link when the caret is at the end of the link text', () => {
        renderEditor();
        setContent(({ link }) => link.select(4, 4));

        pressEnter();

        expect(getHtml()).toBe(`<p>before ${LINK}link</a><br> after</p>`);
        expect(getCaretText()).toBe(' after');
    });

    it('puts the line break after a link that ends the paragraph', () => {
        renderEditor();
        setContent(({ link }) => link.select(4, 4), false);

        pressEnter();

        expect(getHtml()).toBe(`<p>before ${LINK}link</a><br></p>`);
    });

    it('handles INSERT_PARAGRAPH_COMMAND at the end of a link the same way', () => {
        renderEditor();
        setContent(({ link }) => link.select(4, 4));

        update(() => {
            editor.dispatchCommand(INSERT_PARAGRAPH_COMMAND, undefined);
        });

        expect(getHtml()).toBe(`<p>before ${LINK}link</a><br> after</p>`);
    });

    it('splits the link when the caret is in the middle of the link text', () => {
        renderEditor();
        setContent(({ link }) => link.select(2, 2));

        pressEnter();

        expect(getHtml()).toBe(`<p>before ${LINK}li</a><br>${LINK}nk</a> after</p>`);
    });

    it('replaces a selection that ends at the link end with a line break', () => {
        renderEditor();
        setContent(({ link }) => link.select(0, 4));

        pressEnter();

        expect(getHtml()).toBe('<p>before <br> after</p>');
    });
});
