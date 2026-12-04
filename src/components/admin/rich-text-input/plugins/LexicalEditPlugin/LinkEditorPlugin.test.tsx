import React, { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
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
import { getLinkAttributes } from '@/utils/functions/link-url/link-url';
import {
    LinkEditorPlugin,
    LinkEditorPluginProps,
    OPEN_LINK_EDITOR_COMMAND,
    TOGGLE_LINK_EDITOR_COMMAND,
} from './LinkEditorPlugin';
import { $getSelectedLinkNode } from './link-commands';
import { IS_FIELD_FOCUS_HELD_COMMAND, RICH_TEXT_FIELD_SELECTOR } from '../FocusPlugin';

// Jest cannot resolve the package exports that the real RichTextPlugin imports, so it only renders the editable.
// The tests below do not need rich text key handling: Ctrl+K and focus events come from the Lexical core.
jest.mock('@lexical/react/LexicalRichTextPlugin', () => ({
    RichTextPlugin: ({ contentEditable }: { contentEditable: React.ReactNode }) => contentEditable,
}));

const TEXT = COMMON_TEXT_ADMIN.RICH_TEXT.LINK;

/** What an http(s) link gets; mailto: and tel: links get none of it. */
const WEB_URL = 'https://old.com';
const NEW_TAB = getLinkAttributes(WEB_URL);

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
    </LexicalComposer>
);

const renderInModal = (onClose = jest.fn()) =>
    render(
        <Modal isOpen onClose={onClose}>
            <Modal.Content>
                <Editor />
            </Modal.Content>
        </Modal>,
    );

// jsdom warns when a stale editor selection cannot be mapped to a shorter DOM text.
const silenceWarn = () => jest.spyOn(console, 'warn').mockImplementation(() => {});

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

const getSelectedText = () =>
    read(() => {
        const selection = $getSelection();
        return $isRangeSelection(selection) ? selection.getTextContent() : null;
    });

const openPanel = () =>
    act(() => {
        update(() => {
            editor.dispatchCommand(OPEN_LINK_EDITOR_COMMAND, undefined);
        });
    });

const queryPanel = () => screen.queryByRole('dialog', { name: TEXT.PANEL });
const expectPanel = (isOpen: boolean) =>
    isOpen ? expect(queryPanel()).toBeInTheDocument() : expect(queryPanel()).not.toBeInTheDocument();
const getInput = () => screen.getByLabelText(TEXT.URL_LABEL) as HTMLInputElement;
const getEditable = () => screen.getByRole('textbox', { name: 'editor' });

const typeUrl = (value: string) => fireEvent.change(getInput(), { target: { value } });

const clickButton = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

/** Types the URL into the open panel and presses Apply. */
const applyUrl = (value: string) => {
    typeUrl(value);
    clickButton(TEXT.APPLY);
};

/** Dispatches KEY_MODIFIER_COMMAND the way the editor does and reports whether a plugin handled it. */
const dispatchModifier = (init: KeyboardEventInit, overrideKey = false) => {
    const event = new KeyboardEvent('keydown', init);
    // Browser autofill dispatches key events whose `key` is undefined.
    if (overrideKey) Object.defineProperty(event, 'key', { value: undefined });

    let handled = true;
    act(() => {
        update(() => {
            handled = editor.dispatchCommand(KEY_MODIFIER_COMMAND, event);
        });
    });
    return { handled, event };
};

const dispatchToggle = () =>
    act(() => {
        update(() => {
            editor.dispatchCommand(TOGGLE_LINK_EDITOR_COMMAND, undefined);
        });
    });

/** "hello world" with "world" selected. */
const setupSelectedWord = ({ open = false } = {}) => {
    setParagraph(() => [$createTextNode('hello world')]);
    selectText(getFirstText(), 6, 11);
    if (open) openPanel();
};

/** "see <a>site</a> now" with the caret inside the link text. */
const setupCaretInLink = ({ open = false, offset = 2 } = {}) => {
    setParagraph(() => [
        $createTextNode('see '),
        $createLinkNode(WEB_URL, NEW_TAB).append($createTextNode('site')),
        $createTextNode(' now'),
    ]);
    const linkText = read(() => $getRoot().getAllTextNodes()[1]);
    selectText(linkText, offset, offset);
    if (open) openPanel();
};

/** A paragraph with `text`, the caret at `caretOffset`, and the panel open. */
const setupText = (text: string, caretOffset = text.length, { open = true } = {}) => {
    setParagraph(() => [$createTextNode(text)]);
    selectText(getFirstText(), caretOffset);
    if (open) openPanel();
};

describe('LinkEditorPlugin', () => {
    describe('opening', () => {
        it('renders nothing until it is opened', () => {
            render(<Editor />);

            expectPanel(false);
        });

        it('opens an accessible panel with a focused, empty URL input', () => {
            render(<Editor />);
            setupSelectedWord({ open: true });

            expectPanel(true);
            expect(getInput()).toHaveValue('');
            // type="text": native type="url" validation rejects "example.com", mailto: and tel: inside a form.
            expect(getInput()).toHaveAttribute('type', 'text');
            expect(getInput()).toHaveAttribute('inputmode', 'url');
            expect(getInput()).toHaveAttribute('placeholder', TEXT.URL_PLACEHOLDER);
            expect(getInput()).toHaveFocus();
            expect(getInput()).toHaveAttribute('aria-invalid', 'false');
            expect(getInput()).not.toHaveAttribute('aria-describedby');
            expect(screen.queryByRole('button', { name: TEXT.REMOVE })).not.toBeInTheDocument();
        });

        it('renders the panel inside the editor tree, not in a portal', () => {
            const { container } = render(<Editor />);
            setupSelectedWord({ open: true });

            expect(container).toContainElement(queryPanel());
        });

        it('pre-fills the URL and shows Remove when the caret is inside a link', () => {
            render(<Editor />);
            setupCaretInLink({ open: true });

            expect(getInput()).toHaveValue(WEB_URL);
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

            expect(getInput()).toHaveValue(WEB_URL);
        });

        it.each([
            ['Ctrl+K', { key: 'k', ctrlKey: true }],
            ['Cmd+K', { key: 'k', metaKey: true }],
            ['Ctrl+Shift+K', { key: 'K', ctrlKey: true, shiftKey: true }],
            ['Ctrl+K on a Ukrainian layout', { key: 'л', code: 'KeyK', ctrlKey: true }],
        ])('opens with %s and prevents the browser default', (_, init) => {
            render(<Editor />);
            setupSelectedWord();

            const notPrevented = fireEvent.keyDown(getEditable(), init);

            expectPanel(true);
            expect(notPrevented).toBe(false);
        });

        it.each([
            ['Ctrl+B', { key: 'b', ctrlKey: true }],
            ['Ctrl+Alt+K', { key: 'k', code: 'KeyK', ctrlKey: true, altKey: true }],
        ])('ignores %s', (_, init) => {
            render(<Editor />);
            setupSelectedWord();

            const { handled, event } = dispatchModifier(init);

            expect(handled).toBe(false);
            expect(event.defaultPrevented).toBe(false);
            expectPanel(false);
        });

        it('does not throw on a key event whose key is undefined (browser autofill)', () => {
            render(<Editor />);
            setupSelectedWord();

            const { handled } = dispatchModifier({ ctrlKey: true, code: 'KeyA' }, true);

            expect(handled).toBe(false);
            expectPanel(false);
        });

        it('still opens on Ctrl+K by code when the key is undefined', () => {
            render(<Editor />);
            setupSelectedWord();

            const { handled } = dispatchModifier({ ctrlKey: true, code: 'KeyK' }, true);

            expect(handled).toBe(true);
            expectPanel(true);
        });

        it('resets a previous error when it is opened again', () => {
            render(<Editor />);
            setupSelectedWord({ open: true });
            applyUrl('/relative');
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
            const { handled, event } = dispatchModifier({ key: 'k', ctrlKey: true });

            expectPanel(false);
            expect(handled).toBe(false);
            expect(event.defaultPrevented).toBe(false);
        });

        it('closes when the editor becomes disabled', () => {
            render(<Editor />);
            setupSelectedWord({ open: true });

            act(() => editor.setEditable(false));

            expectPanel(false);
        });

        it('opens again once the editor is editable again', () => {
            render(<Editor />);
            setupSelectedWord();
            act(() => editor.setEditable(false));
            act(() => editor.setEditable(true));

            openPanel();

            expectPanel(true);
        });
    });

    describe('applying', () => {
        it('links the selected text with the normalized URL and the new-tab attributes', () => {
            render(<Editor />);
            setupSelectedWord({ open: true });

            applyUrl('  example.com  ');

            expect(getLinks()).toEqual([{ url: 'https://example.com', ...NEW_TAB, text: 'world' }]);
            expect(getText()).toBe('hello world');
            expectPanel(false);
        });

        it('returns focus to the editor after applying', () => {
            render(<Editor />);
            setupSelectedWord({ open: true });

            applyUrl('https://example.com');

            expect(getEditable()).toHaveFocus();
        });

        it.each([
            ['a relative path', '/programs'],
            ['an empty value', '   '],
            // eslint-disable-next-line no-script-url -- verifies script URLs are rejected
            ['a javascript: URL', 'javascript:alert(1)'],
            ['a number', '1234'],
            ['credentials in the URL', 'https://google.com@evil.com'],
            ['a mailto: link with a query', 'mailto:a@b.com?bcc=c@d.com'],
            ['a tel: link with letters', 'tel:abc'],
        ])('shows an inline error and changes nothing for %s', (_, value) => {
            render(<Editor />);
            setupSelectedWord({ open: true });

            applyUrl(value);

            const error = screen.getByRole('alert');
            expect(error).toHaveTextContent(TEXT.INVALID_URL);
            expect(getInput()).toHaveAttribute('aria-invalid', 'true');
            expect(getInput()).toHaveAttribute('aria-describedby', error.id);
            expect(getLinks()).toEqual([]);
            expectPanel(true);
        });

        it('clears the error when the URL is edited', () => {
            render(<Editor />);
            setupSelectedWord({ open: true });
            applyUrl('/programs');

            typeUrl('/programs2');

            expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        });

        it('updates the URL of the link that contains the caret', () => {
            render(<Editor />);
            setupCaretInLink({ open: true });

            applyUrl('new.com');

            expect(getLinks()).toEqual([{ url: 'https://new.com', ...NEW_TAB, text: 'site' }]);
            expect(getText()).toBe('see site now');
        });

        it('fixes the target and rel of an existing link when updating it', () => {
            render(<Editor />);
            setParagraph(() => [$createLinkNode(WEB_URL).append($createTextNode('site'))]);
            selectText(getFirstText(), 1);
            openPanel();

            applyUrl('https://new.com');

            expect(getLinks()).toEqual([{ url: 'https://new.com', ...NEW_TAB, text: 'site' }]);
        });

        it('removes target and rel when an existing link becomes a mailto: link', () => {
            render(<Editor />);
            setupCaretInLink({ open: true });

            applyUrl('a@b.com');

            expect(getLinks()).toEqual([{ url: 'mailto:a@b.com', target: null, rel: null, text: 'site' }]);
        });

        it('inserts the trimmed URL as a link at a collapsed caret outside links', () => {
            render(<Editor />);
            setupText('see ');

            applyUrl('  example.com ');

            expect(getLinks()).toEqual([{ url: 'https://example.com', ...NEW_TAB, text: 'example.com' }]);
            expect(getText()).toBe('see example.com');
        });

        it('inserts a mailto: link without target and rel at a collapsed caret', () => {
            render(<Editor />);
            setupText('write ');

            applyUrl('a@b.com');

            expect(getLinks()).toEqual([{ url: 'mailto:a@b.com', target: null, rel: null, text: 'a@b.com' }]);
        });

        it('opens a link to the selected text as mailto: without a new tab', () => {
            render(<Editor />);
            setupSelectedWord({ open: true });

            applyUrl('a@b.com');

            // The rel is not asserted: $toggleLink may add its own default there, and sanitizers drop it anyway.
            expect(getLinks()).toEqual([expect.objectContaining({ url: 'mailto:a@b.com', target: null })]);
        });

        it('places the caret after an inserted link', () => {
            render(<Editor />);
            setParagraph(() => [$createTextNode('see '), $createTextNode('now')]);
            selectText(getFirstText(), 4);
            openPanel();

            applyUrl('example.com');

            const caret = read(() => {
                const selection = $getSelection();
                return $isRangeSelection(selection) && $getSelectedLinkNode(selection) === null;
            });
            expect(caret).toBe(true);
        });

        it('shows an error instead of inserting a link that would exceed maxLength', () => {
            render(<Editor maxLength={10} />);
            setupText('12345');

            applyUrl('example.com');

            expect(screen.getByRole('alert')).toHaveTextContent(TEXT.getMaxLengthError(10));
            expect(getInput()).toHaveFocus();
            expect(getLinks()).toEqual([]);
            expect(getText()).toBe('12345');
            expectPanel(true);
        });

        it('inserts a link that fits maxLength exactly', () => {
            render(<Editor maxLength={11} />);
            setupText('1');

            applyUrl('abc.com.ua');

            expect(getText()).toBe('1abc.com.ua');
        });

        it('inserts the link when maxLength is not enforced', () => {
            render(<Editor maxLength={10} enforceMaxLength={false} />);
            setupText('12345');

            applyUrl('example.com');

            expect(getText()).toBe('12345example.com');
        });

        it('links the selection even when the link text would not fit maxLength', () => {
            render(<Editor maxLength={11} />);
            setupSelectedWord({ open: true });

            applyUrl('https://a-very-long-domain-name.com');

            expect(getLinks()).toHaveLength(1);
        });

        it('applies on Enter and prevents the parent form submission', () => {
            const onSubmit = jest.fn((event: React.FormEvent) => event.preventDefault());
            render(
                <form onSubmit={onSubmit}>
                    <Editor />
                </form>,
            );
            setupSelectedWord({ open: true });
            typeUrl('example.com');

            const notPrevented = fireEvent.keyDown(getInput(), { key: 'Enter' });

            expect(notPrevented).toBe(false);
            expect(onSubmit).not.toHaveBeenCalled();
            expect(getLinks()).toHaveLength(1);
        });

        it('ignores other keys in the input', () => {
            render(<Editor />);
            setupSelectedWord({ open: true });

            expect(fireEvent.keyDown(getInput(), { key: 'a' })).toBe(true);
            expectPanel(true);
        });
    });

    describe('selection restore', () => {
        it('inserts at the end of the content when there was no selection', () => {
            render(<Editor />);
            setParagraph(() => [$createTextNode('see ')]);
            update(() => $setSelection(null));
            openPanel();

            applyUrl('example.com');

            expect(getText()).toBe('see example.com');
        });

        it('creates a paragraph when the editor has no content and no selection', () => {
            render(<Editor />);
            update(() => {
                $getRoot().clear();
                $setSelection(null);
            });
            openPanel();

            applyUrl('example.com');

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

            applyUrl('example.com');

            expect(getText()).toBe('see example.com');
        });

        it('inserts at the end of the content when the selected text was removed', () => {
            render(<Editor />);
            setupSelectedWord({ open: true });
            setParagraph(() => [$createTextNode('new ')]);

            applyUrl('example.com');

            expect(getText()).toBe('new example.com');
        });

        it('clamps a caret that is past the end of a text that became shorter', () => {
            render(<Editor />);
            setupText('see   ');
            const warnSpy = silenceWarn();
            update(() => {
                ($getRoot().getFirstDescendant() as TextNode).setTextContent('see');
            });
            warnSpy.mockRestore();

            applyUrl('example.com');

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

            applyUrl('example.com');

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

            applyUrl('example.com');

            expect(getText()).toBe('new example.com');
        });
    });

    describe('removing', () => {
        it('unwraps the whole link that contains the caret', () => {
            render(<Editor />);
            setupCaretInLink({ open: true });

            clickButton(TEXT.REMOVE);

            expect(getLinks()).toEqual([]);
            expect(getText()).toBe('see site now');
            expectPanel(false);
        });

        it('unlinks only the selected part of a link', () => {
            render(<Editor />);
            setupCaretInLink();
            selectText(
                read(() => $getRoot().getAllTextNodes()[1]),
                0,
                2,
            );
            openPanel();

            clickButton(TEXT.REMOVE);

            expect(getLinks()).toEqual([{ url: WEB_URL, ...NEW_TAB, text: 'te' }]);
            expect(getText()).toBe('see site now');
        });
    });

    describe('closing', () => {
        it('closes on Cancel and restores the selection', () => {
            render(<Editor />);
            setupSelectedWord({ open: true });
            update(() => $setSelection(null));

            clickButton(TEXT.CANCEL);

            expectPanel(false);
            expect(getLinks()).toEqual([]);
            expect(getSelectedText()).toBe('world');
        });

        it('closes on Escape without letting the event reach document listeners', () => {
            const documentListener = jest.fn();
            document.addEventListener('keydown', documentListener);
            render(<Editor />);
            setupSelectedWord({ open: true });

            const notPrevented = fireEvent.keyDown(getInput(), { key: 'Escape' });

            expect(notPrevented).toBe(false);
            expectPanel(false);
            expect(documentListener).not.toHaveBeenCalled();
            document.removeEventListener('keydown', documentListener);
        });

        it('closes only the panel, not the parent Modal, on Escape', () => {
            const onClose = jest.fn();
            renderInModal(onClose);
            setupSelectedWord({ open: true });

            fireEvent.keyDown(getInput(), { key: 'Escape' });

            expectPanel(false);
            expect(onClose).not.toHaveBeenCalled();
        });

        it('keeps the panel inside the Modal so that its focus trap includes the panel', () => {
            renderInModal();
            setupSelectedWord({ open: true });

            expect(document.querySelector('.modal-container')).toContainElement(queryPanel());
        });

        it('closes on a mousedown outside the panel', () => {
            render(<Editor />);
            setupSelectedWord({ open: true });

            fireEvent.mouseDown(document.body);

            expectPanel(false);
            expect(getLinks()).toEqual([]);
        });

        it('stays open on a mousedown inside the panel', () => {
            render(<Editor />);
            setupSelectedWord({ open: true });

            fireEvent.mouseDown(getInput());

            expectPanel(true);
        });

        it('removes the outside-click listener when closed', () => {
            const removeSpy = jest.spyOn(document, 'removeEventListener');
            render(<Editor />);
            setupSelectedWord({ open: true });

            clickButton(TEXT.CANCEL);

            expect(removeSpy).toHaveBeenCalledWith('mousedown', expect.any(Function), true);
            removeSpy.mockRestore();
        });
    });

    describe('focus leaving the field', () => {
        const renderWithOutside = () =>
            render(
                <>
                    <div data-rich-text-root>
                        <Editor />
                        <button type="button">inside</button>
                    </div>
                    <button type="button">outside</button>
                </>,
            );

        it('closes the panel when the focus moves to an element outside the field', () => {
            renderWithOutside();
            setupSelectedWord({ open: true });

            fireEvent.focusOut(getInput(), { relatedTarget: screen.getByRole('button', { name: 'outside' }) });

            expectPanel(false);
        });

        it('keeps the panel open when the focus moves to another element inside the field', () => {
            renderWithOutside();
            setupSelectedWord({ open: true });

            fireEvent.focusOut(getInput(), { relatedTarget: screen.getByRole('button', { name: 'inside' }) });

            expectPanel(true);
        });

        it('keeps the panel open when the focus goes nowhere (e.g. the window loses focus)', () => {
            renderWithOutside();
            setupSelectedWord({ open: true });

            fireEvent.focusOut(getInput(), { relatedTarget: null });

            expectPanel(true);
        });

        it('stops holding the focus of the field once the panel closed on focus out', () => {
            renderWithOutside();
            setupSelectedWord({ open: true });

            fireEvent.focusOut(getInput(), { relatedTarget: screen.getByRole('button', { name: 'outside' }) });

            let held = true;
            update(() => {
                held = editor.dispatchCommand(IS_FIELD_FOCUS_HELD_COMMAND, undefined);
            });
            expect(held).toBe(false);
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

        dispatchToggle();
        expectPanel(true);

        dispatchToggle();
        expectPanel(false);
        expect(getEditable()).toHaveFocus();
        expect(getLinks()).toEqual([]);
    });

    it('does not open with the toggle command when the editor is disabled', () => {
        render(<Editor />);
        setupSelectedWord();
        act(() => editor.setEditable(false));

        dispatchToggle();

        expectPanel(false);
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
        setupSelectedWord({ open: true });
        typeUrl('example.com');

        const notPrevented = fireEvent.keyDown(getInput(), { key: 'Enter', isComposing: true });

        expect(notPrevented).toBe(true);
        expect(getLinks()).toEqual([]);
        expectPanel(true);
    });

    it('does not close on Escape during IME composition', () => {
        render(<Editor />);
        setupSelectedWord({ open: true });

        fireEvent.keyDown(getInput(), { key: 'Escape', isComposing: true });

        expectPanel(true);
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
    const queryLinkButtons = () => screen.queryAllByRole('button', { name: TEXT.BUTTON });

    /** Focuses the field editor and types the text into it with the caret at the end. */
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

    /** Renders the field, types "Visit " and opens the panel with the given trigger. */
    const renderFieldWithOpenPanel = (open: () => void, props: Partial<RichTextInputProps> = {}, text = 'Visit ') => {
        renderField(props);
        typeIntoField(text);
        open();
    };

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
        renderFieldWithOpenPanel(open, { onChange, onBlur, trimOnBlur: true });
        expect(getInput()).toHaveFocus();

        applyUrl('example.com');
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
        const warnSpy = silenceWarn();
        const onBlur = jest.fn();
        renderFieldWithOpenPanel(openWithCtrlK, { onBlur, trimOnBlur: true });

        act(() => getOutside().focus());
        fireEvent.mouseDown(document.body);
        await flush();

        expectPanel(false);
        expect(onBlur).toHaveBeenCalledTimes(1);
        expect(getFieldText()).toBe('Visit');
        warnSpy.mockRestore();
    });

    it('trims and calls onBlur once when an outside click closes the panel', async () => {
        const warnSpy = silenceWarn();
        const onBlur = jest.fn();
        renderFieldWithOpenPanel(openWithButton, { onBlur, trimOnBlur: true });

        fireEvent.mouseDown(document.body);
        fireEvent.mouseDown(document.body);
        act(() => getOutside().focus());
        await flush();

        expectPanel(false);
        expect(onBlur).toHaveBeenCalledTimes(1);
        expect(getFieldText()).toBe('Visit');
        warnSpy.mockRestore();
    });

    it('calls onBlur once when Tab moves the focus out of the open panel', async () => {
        const warnSpy = silenceWarn();
        const onBlur = jest.fn();
        renderFieldWithOpenPanel(openWithCtrlK, { onBlur, trimOnBlur: true });

        // The panel closes on focusout, so it no longer holds back the blur of the form.
        fireEvent.focusOut(getInput(), { relatedTarget: getOutside() });
        act(() => getOutside().focus());
        await flush();

        expectPanel(false);
        expect(onBlur).toHaveBeenCalledTimes(1);
        warnSpy.mockRestore();
    });

    it('closes the open panel with the toolbar button instead of reopening it', async () => {
        renderFieldWithOpenPanel(openWithButton);
        expectPanel(true);

        fireEvent.mouseDown(getLinkButtons()[0]);
        expectPanel(true);

        fireEvent.click(getLinkButtons()[0]);
        await flush();
        expectPanel(false);
        expect(getEditorElements()[0]).toHaveFocus();

        openWithButton();
        expectPanel(true);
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

        expectPanel(false);
    });

    it('marks the field root that FocusPlugin and the toggle look for', () => {
        renderField();

        expect(getEditorElements()[0].closest(RICH_TEXT_FIELD_SELECTOR)).toContainElement(getLinkButtons()[0]);
    });

    describe('allowLinks', () => {
        it('shows the link button and opens on Ctrl+K by default', () => {
            renderField();
            typeIntoField('Visit ');

            expect(queryLinkButtons()).toHaveLength(1);
            openWithCtrlK();
            expectPanel(true);
        });

        it('has no link button and ignores Ctrl+K when allowLinks is false', () => {
            renderField({ allowLinks: false });
            typeIntoField('Visit ');

            openWithCtrlK();

            expect(queryLinkButtons()).toHaveLength(0);
            expectPanel(false);
        });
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
