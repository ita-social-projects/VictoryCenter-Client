import React, { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LinkPlugin } from '@lexical/react/LexicalLinkPlugin';
import { $createLinkNode, $isLinkNode, LinkNode } from '@lexical/link';
import {
    $createNodeSelection,
    $createParagraphNode,
    $createTextNode,
    $getRoot,
    $getSelection,
    $isRangeSelection,
    $setSelection,
    KEY_MODIFIER_COMMAND,
    LexicalEditor,
    ParagraphNode,
    TextNode,
} from 'lexical';
import { Modal } from '@/components/common/modal/Modal';
import { RichTextInputGroup } from '@/components/admin/input-groups/rich-text-input-group/RichTextInputGroup';
import { RichTextInput, RichTextInputProps } from '@/components/admin/rich-text-input/RichTextInput';
import { HIPPOTHERAPY_PAGE_TEXT } from '@/const/admin/hippotherapy-page';
import { useValidatedRichTextField } from '@/hooks/admin/use-validated-rich-text-field/useValidatedRichTextField';
import { HIPPOTHERAPY_PAGE_VALIDATION_FUNCTIONS } from '@/validation/admin/hippotherapy-page-schema/HippotherapyPageSchema';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { isSafeLinkUrl, LINK_ATTRIBUTES } from '@/utils/functions/link-url/link-url';
import {
    $getSelectedLinkNode,
    LinkEditorPlugin,
    LinkEditorPluginProps,
    OPEN_LINK_EDITOR_COMMAND,
    TOGGLE_LINK_EDITOR_COMMAND,
} from './LinkEditorPlugin';
import { IS_FIELD_FOCUS_HELD_COMMAND, RICH_TEXT_FIELD_SELECTOR } from './FocusPlugin';

// Jest cannot resolve the package exports that the real RichTextPlugin imports, so it only renders the editable.
// The tests below do not need rich text key handling: Ctrl+K and focus events come from the Lexical core.
jest.mock('@lexical/react/LexicalRichTextPlugin', () => ({
    RichTextPlugin: ({ contentEditable }: { contentEditable: React.ReactNode }) => contentEditable,
}));

const TEXT = COMMON_TEXT_ADMIN.RICH_TEXT.LINK;

const throwError = (error: Error) => {
    throw error;
};

let editor: LexicalEditor;

const CaptureEditor = () => {
    [editor] = useLexicalComposerContext();
    return null;
};

const Editor = (props: LinkEditorPluginProps) => (
    <LexicalComposer initialConfig={{ namespace: 'test', nodes: [LinkNode], onError: throwError }}>
        <CaptureEditor />
        <LinkEditorPlugin {...props} />
        <ContentEditable aria-label="editor" />
        <LinkPlugin validateUrl={isSafeLinkUrl} attributes={LINK_ATTRIBUTES} />
    </LexicalComposer>
);

const update = (fn: () => void) => editor.update(fn, { discrete: true });

const read = <T,>(fn: () => T) => editor.getEditorState().read(fn);

/** Sets the editor content to one paragraph with the given nodes. */
const setParagraph = (build: () => Array<TextNode | LinkNode>) =>
    update(() => {
        $getRoot()
            .clear()
            .append($createParagraphNode().append(...build()));
    });

const getText = () => read(() => $getRoot().getTextContent());

const getFirstText = () => read(() => $getRoot().getFirstDescendant() as TextNode);

const selectText = (node: TextNode, anchorOffset: number, focusOffset = anchorOffset) =>
    update(() => {
        node.getWritable().select(anchorOffset, focusOffset);
    });

const getLinks = () =>
    read(() =>
        $getRoot()
            .getChildren<ParagraphNode>()
            .flatMap((paragraph) => paragraph.getChildren())
            .filter($isLinkNode)
            .map((link) => ({
                url: link.getURL(),
                target: link.getTarget(),
                rel: link.getRel(),
                text: link.getTextContent(),
            })),
    );

const openPanel = () =>
    act(() => {
        update(() => {
            editor.dispatchCommand(OPEN_LINK_EDITOR_COMMAND, undefined);
        });
    });

const queryPanel = () => screen.queryByRole('dialog', { name: TEXT.PANEL });
const getInput = () => screen.getByLabelText(TEXT.URL_LABEL) as HTMLInputElement;

const typeUrl = (value: string) => fireEvent.change(getInput(), { target: { value } });

const clickButton = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

/** "hello world" with "world" selected. */
const setupSelectedWord = () => {
    setParagraph(() => [$createTextNode('hello world')]);
    selectText(getFirstText(), 6, 11);
};

/** "see <a>site</a> now" with the caret inside the link text. */
const setupCaretInLink = (offset = 2) => {
    setParagraph(() => [
        $createTextNode('see '),
        $createLinkNode('https://old.com', LINK_ATTRIBUTES).append($createTextNode('site')),
        $createTextNode(' now'),
    ]);
    const linkText = read(() => $getRoot().getAllTextNodes()[1]);
    selectText(linkText, offset, offset);
};

const NEW_TAB = { target: '_blank', rel: 'noopener noreferrer' };

describe('LinkEditorPlugin', () => {
    describe('opening', () => {
        it('renders nothing until it is opened', () => {
            render(<Editor />);

            expect(queryPanel()).not.toBeInTheDocument();
        });

        it('opens an accessible panel with a focused, empty URL input', () => {
            render(<Editor />);
            setupSelectedWord();

            openPanel();

            expect(queryPanel()).toBeInTheDocument();
            expect(getInput()).toHaveValue('');
            expect(getInput()).toHaveAttribute('type', 'url');
            expect(getInput()).toHaveAttribute('placeholder', TEXT.URL_PLACEHOLDER);
            expect(getInput()).toHaveFocus();
            expect(getInput()).toHaveAttribute('aria-invalid', 'false');
            expect(getInput()).not.toHaveAttribute('aria-describedby');
            expect(screen.queryByRole('button', { name: TEXT.REMOVE })).not.toBeInTheDocument();
        });

        it('renders the panel inside the editor tree, not in a portal', () => {
            const { container } = render(<Editor />);
            setupSelectedWord();

            openPanel();

            expect(container).toContainElement(queryPanel());
        });

        it('pre-fills the URL and shows Remove when the caret is inside a link', () => {
            render(<Editor />);
            setupCaretInLink();

            openPanel();

            expect(getInput()).toHaveValue('https://old.com');
            expect(screen.getByRole('button', { name: TEXT.REMOVE })).toBeInTheDocument();
        });

        it('pre-fills the URL when only the focus of the selection is inside a link', () => {
            render(<Editor />);
            setupCaretInLink();
            update(() => {
                const [before, linkText] = $getRoot().getAllTextNodes();
                const selection = $getSelection();
                if ($isRangeSelection(selection)) {
                    selection.anchor.set(before.getKey(), 0, 'text');
                    selection.focus.set(linkText.getKey(), 2, 'text');
                }
            });

            openPanel();

            expect(getInput()).toHaveValue('https://old.com');
        });

        it.each([
            ['Ctrl+K', { key: 'k', ctrlKey: true }],
            ['Cmd+K', { key: 'k', metaKey: true }],
            ['Ctrl+Shift+K', { key: 'K', ctrlKey: true, shiftKey: true }],
            ['Ctrl+K on a Ukrainian layout', { key: 'л', code: 'KeyK', ctrlKey: true }],
        ])('opens with %s and prevents the browser default', (_, init) => {
            render(<Editor />);
            setupSelectedWord();

            const notPrevented = fireEvent.keyDown(screen.getByRole('textbox', { name: 'editor' }), init);

            expect(queryPanel()).toBeInTheDocument();
            expect(notPrevented).toBe(false);
        });

        it.each([
            ['Ctrl+B', { key: 'b', ctrlKey: true }],
            ['Ctrl+Alt+K', { key: 'k', code: 'KeyK', ctrlKey: true, altKey: true }],
        ])('ignores %s', (_, init) => {
            render(<Editor />);
            setupSelectedWord();

            const event = new KeyboardEvent('keydown', init);
            let handled = true;
            act(() => {
                update(() => {
                    handled = editor.dispatchCommand(KEY_MODIFIER_COMMAND, event);
                });
            });

            expect(handled).toBe(false);
            expect(event.defaultPrevented).toBe(false);
            expect(queryPanel()).not.toBeInTheDocument();
        });

        it('resets a previous error when it is opened again', () => {
            render(<Editor />);
            setupSelectedWord();
            openPanel();
            typeUrl('/relative');
            clickButton(TEXT.APPLY);
            expect(screen.getByRole('alert')).toBeInTheDocument();

            openPanel();

            expect(screen.queryByRole('alert')).not.toBeInTheDocument();
            expect(getInput()).toHaveValue('');
        });
    });

    describe('disabled editor', () => {
        it('does not open from the command or Ctrl+K', () => {
            render(<Editor />);
            setupSelectedWord();
            act(() => editor.setEditable(false));

            openPanel();
            const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true });
            let handled = true;
            act(() => {
                update(() => {
                    handled = editor.dispatchCommand(KEY_MODIFIER_COMMAND, event);
                });
            });

            expect(queryPanel()).not.toBeInTheDocument();
            expect(handled).toBe(false);
            expect(event.defaultPrevented).toBe(false);
        });

        it('closes when the editor becomes disabled', () => {
            render(<Editor />);
            setupSelectedWord();
            openPanel();

            act(() => editor.setEditable(false));

            expect(queryPanel()).not.toBeInTheDocument();
        });

        it('opens again once the editor is editable again', () => {
            render(<Editor />);
            setupSelectedWord();
            act(() => editor.setEditable(false));
            act(() => editor.setEditable(true));

            openPanel();

            expect(queryPanel()).toBeInTheDocument();
        });
    });

    describe('applying', () => {
        it('links the selected text with the normalized URL and the new-tab attributes', () => {
            render(<Editor />);
            setupSelectedWord();
            openPanel();

            typeUrl('  example.com  ');
            clickButton(TEXT.APPLY);

            expect(getLinks()).toEqual([{ url: 'https://example.com', ...NEW_TAB, text: 'world' }]);
            expect(getText()).toBe('hello world');
            expect(queryPanel()).not.toBeInTheDocument();
        });

        it('returns focus to the editor after applying', () => {
            render(<Editor />);
            setupSelectedWord();
            openPanel();

            typeUrl('https://example.com');
            clickButton(TEXT.APPLY);

            expect(screen.getByRole('textbox', { name: 'editor' })).toHaveFocus();
        });

        it.each([
            ['a relative path', '/programs'],
            ['an empty value', '   '],
            // eslint-disable-next-line no-script-url -- verifies script URLs are rejected
            ['a javascript: URL', 'javascript:alert(1)'],
            ['a number', '1234'],
        ])('shows an inline error and changes nothing for %s', (_, value) => {
            render(<Editor />);
            setupSelectedWord();
            openPanel();

            typeUrl(value);
            clickButton(TEXT.APPLY);

            const error = screen.getByRole('alert');
            expect(error).toHaveTextContent(TEXT.INVALID_URL);
            expect(getInput()).toHaveAttribute('aria-invalid', 'true');
            expect(getInput()).toHaveAttribute('aria-describedby', error.id);
            expect(getLinks()).toEqual([]);
            expect(queryPanel()).toBeInTheDocument();
        });

        it('clears the error when the URL is edited', () => {
            render(<Editor />);
            setupSelectedWord();
            openPanel();
            typeUrl('/programs');
            clickButton(TEXT.APPLY);

            typeUrl('/programs2');

            expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        });

        it('updates the URL of the link that contains the caret', () => {
            render(<Editor />);
            setupCaretInLink();
            openPanel();

            typeUrl('new.com');
            clickButton(TEXT.APPLY);

            expect(getLinks()).toEqual([{ url: 'https://new.com', ...NEW_TAB, text: 'site' }]);
            expect(getText()).toBe('see site now');
        });

        it('fixes the target and rel of an existing link when updating it', () => {
            render(<Editor />);
            setParagraph(() => [$createLinkNode('https://old.com').append($createTextNode('site'))]);
            selectText(getFirstText(), 1);
            openPanel();

            typeUrl('https://new.com');
            clickButton(TEXT.APPLY);

            expect(getLinks()).toEqual([{ url: 'https://new.com', ...NEW_TAB, text: 'site' }]);
        });

        it('inserts the trimmed URL as a link at a collapsed caret outside links', () => {
            render(<Editor />);
            setParagraph(() => [$createTextNode('see ')]);
            selectText(getFirstText(), 4);
            openPanel();

            typeUrl('  example.com ');
            clickButton(TEXT.APPLY);

            expect(getLinks()).toEqual([{ url: 'https://example.com', ...NEW_TAB, text: 'example.com' }]);
            expect(getText()).toBe('see example.com');
        });

        it('places the caret after an inserted link', () => {
            render(<Editor />);
            setParagraph(() => [$createTextNode('see '), $createTextNode('now')]);
            selectText(getFirstText(), 4);
            openPanel();

            typeUrl('example.com');
            clickButton(TEXT.APPLY);

            const caret = read(() => {
                const selection = $getSelection();
                return $isRangeSelection(selection) && $getSelectedLinkNode(selection) === null;
            });
            expect(caret).toBe(true);
        });

        it('shows an error instead of inserting a link that would exceed maxLength', () => {
            render(<Editor maxLength={10} />);
            setParagraph(() => [$createTextNode('12345')]);
            selectText(getFirstText(), 5);
            openPanel();

            typeUrl('example.com');
            clickButton(TEXT.APPLY);

            expect(screen.getByRole('alert')).toHaveTextContent(TEXT.getMaxLengthError(10));
            expect(getInput()).toHaveFocus();
            expect(getLinks()).toEqual([]);
            expect(getText()).toBe('12345');
            expect(queryPanel()).toBeInTheDocument();
        });

        it('inserts a link that fits maxLength exactly', () => {
            render(<Editor maxLength={11} />);
            setParagraph(() => [$createTextNode('1')]);
            selectText(getFirstText(), 1);
            openPanel();

            typeUrl('abc.com.ua');
            clickButton(TEXT.APPLY);

            expect(getText()).toBe('1abc.com.ua');
        });

        it('inserts the link when maxLength is not enforced', () => {
            render(<Editor maxLength={10} enforceMaxLength={false} />);
            setParagraph(() => [$createTextNode('12345')]);
            selectText(getFirstText(), 5);
            openPanel();

            typeUrl('example.com');
            clickButton(TEXT.APPLY);

            expect(getText()).toBe('12345example.com');
        });

        it('links the selection even when the link text would not fit maxLength', () => {
            render(<Editor maxLength={11} />);
            setupSelectedWord();
            openPanel();

            typeUrl('https://a-very-long-domain-name.com');
            clickButton(TEXT.APPLY);

            expect(getLinks()).toHaveLength(1);
        });

        it('applies on Enter and prevents the parent form submission', () => {
            const onSubmit = jest.fn((event: React.FormEvent) => event.preventDefault());
            render(
                <form onSubmit={onSubmit}>
                    <Editor />
                </form>,
            );
            setupSelectedWord();
            openPanel();
            typeUrl('example.com');

            const notPrevented = fireEvent.keyDown(getInput(), { key: 'Enter' });

            expect(notPrevented).toBe(false);
            expect(onSubmit).not.toHaveBeenCalled();
            expect(getLinks()).toHaveLength(1);
        });

        it('ignores other keys in the input', () => {
            render(<Editor />);
            setupSelectedWord();
            openPanel();

            expect(fireEvent.keyDown(getInput(), { key: 'a' })).toBe(true);
            expect(queryPanel()).toBeInTheDocument();
        });
    });

    describe('selection restore', () => {
        it('inserts at the end of the content when there was no selection', () => {
            render(<Editor />);
            setParagraph(() => [$createTextNode('see ')]);
            update(() => $setSelection(null));
            openPanel();

            typeUrl('example.com');
            clickButton(TEXT.APPLY);

            expect(getText()).toBe('see example.com');
        });

        it('creates a paragraph when the editor has no content and no selection', () => {
            render(<Editor />);
            update(() => {
                $getRoot().clear();
                $setSelection(null);
            });
            openPanel();

            typeUrl('example.com');
            clickButton(TEXT.APPLY);

            expect(getLinks()).toEqual([{ url: 'https://example.com', ...NEW_TAB, text: 'example.com' }]);
        });

        it('inserts at the end of the content when the selection is not a text range', () => {
            render(<Editor />);
            setParagraph(() => [$createTextNode('see ')]);
            update(() => {
                const selection = $createNodeSelection();
                selection.add($getRoot().getFirstDescendant()!.getKey());
                $setSelection(selection);
            });
            openPanel();

            expect(screen.queryByRole('button', { name: TEXT.REMOVE })).not.toBeInTheDocument();

            typeUrl('example.com');
            clickButton(TEXT.APPLY);

            expect(getText()).toBe('see example.com');
        });

        it('inserts at the end of the content when the selected text was removed', () => {
            render(<Editor />);
            setupSelectedWord();
            openPanel();
            setParagraph(() => [$createTextNode('new ')]);

            typeUrl('example.com');
            clickButton(TEXT.APPLY);

            expect(getText()).toBe('new example.com');
        });

        it('clamps a caret that is past the end of a text that became shorter', () => {
            render(<Editor />);
            setParagraph(() => [$createTextNode('see   ')]);
            selectText(getFirstText(), 6);
            openPanel();
            // jsdom warns that the stale editor selection cannot be mapped to the shorter DOM text.
            const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
            update(() => {
                ($getRoot().getFirstDescendant() as TextNode).setTextContent('see');
            });
            warnSpy.mockRestore();

            typeUrl('example.com');
            clickButton(TEXT.APPLY);

            expect(getText()).toBe('seeexample.com');
        });

        it('restores a caret in an empty paragraph', () => {
            render(<Editor />);
            update(() => {
                const paragraph = $createParagraphNode();
                $getRoot().clear().append(paragraph);
                paragraph.select();
            });
            openPanel();

            typeUrl('example.com');
            clickButton(TEXT.APPLY);

            expect(getLinks()).toEqual([{ url: 'https://example.com', ...NEW_TAB, text: 'example.com' }]);
        });

        it('falls back to the end when a saved element point no longer exists', () => {
            render(<Editor />);
            update(() => {
                const paragraph = $createParagraphNode();
                $getRoot().clear().append(paragraph);
                paragraph.select();
            });
            openPanel();
            setParagraph(() => [$createTextNode('new ')]);

            typeUrl('example.com');
            clickButton(TEXT.APPLY);

            expect(getText()).toBe('new example.com');
        });
    });

    describe('removing', () => {
        it('unwraps the whole link that contains the caret', () => {
            render(<Editor />);
            setupCaretInLink();
            openPanel();

            clickButton(TEXT.REMOVE);

            expect(getLinks()).toEqual([]);
            expect(getText()).toBe('see site now');
            expect(queryPanel()).not.toBeInTheDocument();
        });

        it('unlinks only the selected part of a link', () => {
            render(<Editor />);
            setupCaretInLink();
            const linkText = read(() => $getRoot().getAllTextNodes()[1]);
            selectText(linkText, 0, 2);
            openPanel();

            clickButton(TEXT.REMOVE);

            expect(getLinks()).toEqual([{ url: 'https://old.com', ...NEW_TAB, text: 'te' }]);
            expect(getText()).toBe('see site now');
        });
    });

    describe('closing', () => {
        it('closes on Cancel and restores the selection', () => {
            render(<Editor />);
            setupSelectedWord();
            openPanel();
            update(() => $setSelection(null));

            clickButton(TEXT.CANCEL);

            expect(queryPanel()).not.toBeInTheDocument();
            expect(getLinks()).toEqual([]);
            expect(
                read(() => {
                    const selection = $getSelection();
                    return $isRangeSelection(selection) ? selection.getTextContent() : null;
                }),
            ).toBe('world');
        });

        it('closes on Escape without letting the event reach document listeners', () => {
            const documentListener = jest.fn();
            document.addEventListener('keydown', documentListener);
            render(<Editor />);
            setupSelectedWord();
            openPanel();

            const notPrevented = fireEvent.keyDown(getInput(), { key: 'Escape' });

            expect(notPrevented).toBe(false);
            expect(queryPanel()).not.toBeInTheDocument();
            expect(documentListener).not.toHaveBeenCalled();
            document.removeEventListener('keydown', documentListener);
        });

        it('closes only the panel, not the parent Modal, on Escape', () => {
            const onClose = jest.fn();
            render(
                <Modal isOpen onClose={onClose}>
                    <Modal.Content>
                        <Editor />
                    </Modal.Content>
                </Modal>,
            );
            setupSelectedWord();
            openPanel();

            fireEvent.keyDown(getInput(), { key: 'Escape' });

            expect(queryPanel()).not.toBeInTheDocument();
            expect(onClose).not.toHaveBeenCalled();
        });

        it('keeps the panel inside the Modal so that its focus trap includes the panel', () => {
            render(
                <Modal isOpen onClose={jest.fn()}>
                    <Modal.Content>
                        <Editor />
                    </Modal.Content>
                </Modal>,
            );
            setupSelectedWord();
            openPanel();

            expect(document.querySelector('.modal-container')).toContainElement(queryPanel());
        });

        it('closes on a mousedown outside the panel', () => {
            render(<Editor />);
            setupSelectedWord();
            openPanel();

            fireEvent.mouseDown(document.body);

            expect(queryPanel()).not.toBeInTheDocument();
            expect(getLinks()).toEqual([]);
        });

        it('stays open on a mousedown inside the panel', () => {
            render(<Editor />);
            setupSelectedWord();
            openPanel();

            fireEvent.mouseDown(getInput());

            expect(queryPanel()).toBeInTheDocument();
        });

        it('removes the outside-click listener when closed', () => {
            const removeSpy = jest.spyOn(document, 'removeEventListener');
            render(<Editor />);
            setupSelectedWord();
            openPanel();

            clickButton(TEXT.CANCEL);

            expect(removeSpy).toHaveBeenCalledWith('mousedown', expect.any(Function), true);
            removeSpy.mockRestore();
        });
    });
});

describe('$getSelectedLinkNode', () => {
    it('returns null for a missing selection', () => {
        render(<Editor />);

        expect(read(() => $getSelectedLinkNode(null))).toBeNull();
    });
});

describe('LinkEditorPlugin toggle, focus hold and IME', () => {
    const toggle = () =>
        act(() => {
            update(() => {
                editor.dispatchCommand(TOGGLE_LINK_EDITOR_COMMAND, undefined);
            });
        });

    const isFocusHeld = () => {
        let held = false;
        update(() => {
            held = editor.dispatchCommand(IS_FIELD_FOCUS_HELD_COMMAND, undefined);
        });
        return held;
    };

    it('opens with the toggle command when closed and closes, returning focus, when open', () => {
        render(<Editor />);
        setupSelectedWord();

        toggle();
        expect(queryPanel()).toBeInTheDocument();

        toggle();
        expect(queryPanel()).not.toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'editor' })).toHaveFocus();
        expect(getLinks()).toEqual([]);
    });

    it('does not open with the toggle command when the editor is disabled', () => {
        render(<Editor />);
        setupSelectedWord();
        act(() => editor.setEditable(false));

        toggle();

        expect(queryPanel()).not.toBeInTheDocument();
    });

    it('holds the focus of the field only while the panel is open', () => {
        render(<Editor />);
        setupSelectedWord();
        expect(isFocusHeld()).toBe(false);

        openPanel();
        expect(isFocusHeld()).toBe(true);

        clickButton(TEXT.CANCEL);
        expect(isFocusHeld()).toBe(false);
    });

    it('does not apply on Enter during IME composition', () => {
        render(<Editor />);
        setupSelectedWord();
        openPanel();
        typeUrl('example.com');

        const notPrevented = fireEvent.keyDown(getInput(), { key: 'Enter', isComposing: true });

        expect(notPrevented).toBe(true);
        expect(getLinks()).toEqual([]);
        expect(queryPanel()).toBeInTheDocument();
    });

    it('does not close on Escape during IME composition', () => {
        render(<Editor />);
        setupSelectedWord();
        openPanel();

        fireEvent.keyDown(getInput(), { key: 'Escape', isComposing: true });

        expect(queryPanel()).toBeInTheDocument();
    });
});

describe('LinkEditorPlugin inside RichTextInput', () => {
    type EditorElement = HTMLElement & { __lexicalEditor: LexicalEditor };

    // Lexical scrolls a collapsed caret in the focused editor into view, and jsdom has no Range geometry.
    beforeAll(() => {
        Range.prototype.getBoundingClientRect = () => document.body.getBoundingClientRect();
    });

    afterAll(() => {
        delete (Range.prototype as Partial<Range>).getBoundingClientRect;
    });

    const getEditorElements = () => screen.getAllByRole('textbox', { name: COMMON_TEXT_ADMIN.RICH_TEXT.EDITOR });
    const getFieldEditor = (index = 0) => (getEditorElements()[index] as EditorElement).__lexicalEditor;
    const getLinkButtons = () => screen.getAllByRole('button', { name: TEXT.BUTTON });

    /** Focuses the field editor and types "Visit " into it with the caret at the end. */
    const typeIntoField = (text: string) => {
        act(() => getEditorElements()[0].focus());
        act(() => {
            getFieldEditor().update(
                () => {
                    const textNode = $createTextNode(text);
                    $getRoot().clear().append($createParagraphNode().append(textNode));
                    textNode.select(text.length, text.length);
                },
                { discrete: true },
            );
        });
    };

    const getFieldText = () =>
        getFieldEditor()
            .getEditorState()
            .read(() => $getRoot().getTextContent());

    /** A real mouse click on a toolbar button: mousedown (focus kept by the toolbar), then click. */
    const clickToolbarButton = (button: HTMLElement) => {
        fireEvent.mouseDown(button);
        fireEvent.click(button);
    };

    const openWithCtrlK = () => fireEvent.keyDown(getEditorElements()[0], { key: 'k', ctrlKey: true });
    const openWithButton = () => clickToolbarButton(getLinkButtons()[0]);

    const renderField = (props: Partial<RichTextInputProps> = {}) =>
        render(
            <>
                <RichTextInput id="field" name="field" value="" onChange={jest.fn()} maxLength={100} {...props} />
                <input aria-label="outside" />
            </>,
        );

    const getOutside = () => screen.getByRole('textbox', { name: 'outside' });

    // Lexical commits non-discrete updates (editor.focus(), the trim on blur) in a microtask: run them inside act.
    const flush = () =>
        act(async () => {
            await Promise.resolve();
        });

    it.each([
        ['Ctrl+K', openWithCtrlK],
        ['the toolbar button', openWithButton],
    ])('keeps the space typed before a link opened with %s', async (_, open) => {
        const onChange = jest.fn();
        const onBlur = jest.fn();
        renderField({ onChange, onBlur, trimOnBlur: true });
        typeIntoField('Visit ');

        open();
        expect(getInput()).toHaveFocus();

        typeUrl('example.com');
        clickButton(TEXT.APPLY);
        await flush();

        expect(getFieldText()).toBe('Visit example.com');
        expect(onChange).toHaveBeenLastCalledWith(
            '<p>Visit <a href="https://example.com" target="_blank" rel="noopener noreferrer">example.com</a></p>',
        );
        expect(onBlur).not.toHaveBeenCalled();
        expect(getEditorElements()[0]).toHaveFocus();
    });

    it('does not call onBlur when the focus goes from the editor to the panel', async () => {
        const onBlur = jest.fn();
        const onFocus = jest.fn();
        renderField({ onBlur, onFocus });
        typeIntoField('Visit ');
        expect(onFocus).toHaveBeenCalledTimes(1);

        openWithCtrlK();

        expect(getInput()).toHaveFocus();
        expect(onBlur).not.toHaveBeenCalled();

        clickButton(TEXT.CANCEL);
        await flush();

        expect(getEditorElements()[0]).toHaveFocus();
        expect(onBlur).not.toHaveBeenCalled();
        expect(onFocus).toHaveBeenCalledTimes(1);
    });

    it('trims and calls onBlur once when the focus moves from the panel to outside the field', async () => {
        // jsdom warns that the caret after the trimmed space cannot be mapped to the shorter DOM text.
        const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
        const onBlur = jest.fn();
        renderField({ onBlur, trimOnBlur: true });
        typeIntoField('Visit ');
        openWithCtrlK();

        act(() => getOutside().focus());
        fireEvent.mouseDown(document.body);
        await flush();

        expect(onBlur).toHaveBeenCalledTimes(1);
        expect(getFieldText()).toBe('Visit');
        warnSpy.mockRestore();
    });

    it('trims and calls onBlur once when an outside click closes the panel', async () => {
        // jsdom warns that the caret after the trimmed space cannot be mapped to the shorter DOM text.
        const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
        const onBlur = jest.fn();
        renderField({ onBlur, trimOnBlur: true });
        typeIntoField('Visit ');
        openWithButton();

        fireEvent.mouseDown(document.body);
        fireEvent.mouseDown(document.body);
        act(() => getOutside().focus());
        await flush();

        expect(queryPanel()).not.toBeInTheDocument();
        expect(onBlur).toHaveBeenCalledTimes(1);
        expect(getFieldText()).toBe('Visit');
        warnSpy.mockRestore();
    });

    it('closes the open panel with the toolbar button instead of reopening it', async () => {
        renderField();
        typeIntoField('Visit ');
        openWithButton();
        expect(queryPanel()).toBeInTheDocument();

        fireEvent.mouseDown(getLinkButtons()[0]);
        expect(queryPanel()).toBeInTheDocument();

        fireEvent.click(getLinkButtons()[0]);
        await flush();
        expect(queryPanel()).not.toBeInTheDocument();
        expect(getEditorElements()[0]).toHaveFocus();

        openWithButton();
        expect(queryPanel()).toBeInTheDocument();
        await flush();
    });

    it('closes the panel on a mousedown on the link button of another field', async () => {
        render(
            <>
                <RichTextInput id="first" name="first" value="" onChange={jest.fn()} maxLength={100} />
                <RichTextInput id="second" name="second" value="" onChange={jest.fn()} maxLength={100} />
            </>,
        );
        typeIntoField('Visit ');
        openWithButton();

        fireEvent.mouseDown(getLinkButtons()[1]);
        await flush();

        expect(queryPanel()).not.toBeInTheDocument();
    });

    it('marks the field root that FocusPlugin and the toggle look for', () => {
        renderField();

        expect(getEditorElements()[0].closest(RICH_TEXT_FIELD_SELECTOR)).toContainElement(getLinkButtons()[0]);
    });

    it('shows no validation error when the panel opens on an empty field, only once the focus leaves', async () => {
        const ERROR = HIPPOTHERAPY_PAGE_VALIDATION_FUNCTIONS.validateText('', HIPPOTHERAPY_PAGE_TEXT.MIN_TEXT_LENGTH)!;
        const ValidatedField = () => {
            const [value, setValue] = useState('');
            const { error, handleChange, handleBlur } = useValidatedRichTextField({ value, onChange: setValue });
            return (
                <>
                    <RichTextInputGroup
                        id="validated"
                        name="validated"
                        label="Label"
                        value={value}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={error}
                        maxLength={100}
                    />
                    <input aria-label="outside" />
                </>
            );
        };
        render(<ValidatedField />);
        act(() => getEditorElements()[0].focus());

        openWithButton();

        expect(getInput()).toHaveFocus();
        expect(screen.queryByText(ERROR)).not.toBeInTheDocument();

        act(() => getOutside().focus());
        await flush();

        expect(screen.getByText(ERROR)).toBeInTheDocument();
    });
});
