import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
    $getSelection,
    BaseSelection,
    COMMAND_PRIORITY_LOW,
    KEY_MODIFIER_COMMAND,
    RangeSelection,
    createCommand,
} from 'lexical';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { isSafeLinkUrl, normalizeLinkUrl } from '@/utils/functions/link-url/link-url';
import { getRichTextField, IS_FIELD_FOCUS_HELD_COMMAND } from '../FocusPlugin';
import { $applyLink, $getSelectedLinkNode, $restoreSelection, $unlink } from './link-commands';
import { LinkPanel } from './LinkPanel';

const TEXT = COMMON_TEXT_ADMIN.RICH_TEXT.LINK;

export const OPEN_LINK_EDITOR_COMMAND = createCommand<void>('OPEN_LINK_EDITOR_COMMAND');
/** Opens the panel, or closes it when it is open (the toolbar button). */
export const TOGGLE_LINK_EDITOR_COMMAND = createCommand<void>('TOGGLE_LINK_EDITOR_COMMAND');

/** Marks the toolbar button that toggles the panel; a mousedown on it is not an outside click. */
const TOGGLE_SELECTOR = '[data-link-editor-toggle]';

// `key` can be undefined in synthetic events (e.g. browser autofill), so it is optional-chained.
const isOpenShortcut = ({ ctrlKey, metaKey, altKey, key, code }: KeyboardEvent) =>
    (ctrlKey || metaKey) && !altKey && (key?.toLowerCase() === 'k' || code === 'KeyK');

export interface LinkEditorPluginProps {
    maxLength?: number;
    enforceMaxLength?: boolean;
}

export const LinkEditorPlugin = ({ maxLength = Infinity, enforceMaxLength = true }: LinkEditorPluginProps) => {
    const [editor] = useLexicalComposerContext();
    const [isOpen, setIsOpen] = useState(false);
    const [url, setUrl] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isInsideLink, setIsInsideLink] = useState(false);
    const savedSelection = useRef<BaseSelection | null>(null);
    // Set synchronously, before the panel renders, so the editor blur caused by opening it is already deferred.
    const isOpenRef = useRef(false);
    const panelRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const setOpen = useCallback((open: boolean) => {
        isOpenRef.current = open;
        setIsOpen(open);
    }, []);

    const $open = useCallback(() => {
        if (!editor.isEditable()) return false;

        const selection = $getSelection();
        const link = $getSelectedLinkNode(selection);

        savedSelection.current = selection?.clone() ?? null;
        setUrl(link?.getURL() ?? '');
        setIsInsideLink(link !== null);
        setError(null);
        setOpen(true);
        return true;
    }, [editor, setOpen]);

    // editor.focus() only re-applies the selection, so the root element is focused explicitly as well.
    const focusEditor = useCallback(() => {
        editor.getRootElement()?.focus({ preventScroll: true });
        editor.focus();
    }, [editor]);

    const close = useCallback(
        (returnFocus: boolean) => {
            setOpen(false);
            setError(null);

            if (returnFocus) {
                editor.update(
                    () => {
                        $restoreSelection(savedSelection.current);
                    },
                    { discrete: true },
                );
                focusEditor();
            }
        },
        [editor, focusEditor, setOpen],
    );

    const runOnSavedSelection = useCallback(
        (action: (selection: RangeSelection) => string | null) => {
            let actionError: string | null = null;

            editor.update(
                () => {
                    actionError = action($restoreSelection(savedSelection.current));
                },
                { discrete: true },
            );

            if (actionError) {
                setError(actionError);
                // Restoring the editor selection may move the browser focus into the editor.
                inputRef.current?.focus();
                return;
            }

            setOpen(false);
            setError(null);
            focusEditor();
        },
        [editor, focusEditor, setOpen],
    );

    const apply = useCallback(() => {
        const href = normalizeLinkUrl(url);

        if (!isSafeLinkUrl(href)) {
            setError(TEXT.INVALID_URL);
            return;
        }

        runOnSavedSelection((selection) =>
            $applyLink(selection, href, url, { maxLength, enforceMaxLength }) === 'max-length'
                ? TEXT.getMaxLengthError(maxLength)
                : null,
        );
    }, [url, enforceMaxLength, maxLength, runOnSavedSelection]);

    const remove = useCallback(() => {
        runOnSavedSelection((selection) => {
            $unlink(selection);
            return null;
        });
    }, [runOnSavedSelection]);

    useEffect(() => editor.registerCommand(OPEN_LINK_EDITOR_COMMAND, $open, COMMAND_PRIORITY_LOW), [editor, $open]);

    useEffect(
        () =>
            editor.registerCommand(
                TOGGLE_LINK_EDITOR_COMMAND,
                () => {
                    if (!isOpenRef.current) return $open();

                    close(true);
                    return true;
                },
                COMMAND_PRIORITY_LOW,
            ),
        [editor, $open, close],
    );

    // While the panel is open (or opening), the focus is still in the field, so FocusPlugin defers the blur.
    useEffect(
        () => editor.registerCommand(IS_FIELD_FOCUS_HELD_COMMAND, () => isOpenRef.current, COMMAND_PRIORITY_LOW),
        [editor],
    );

    useEffect(
        () =>
            editor.registerCommand(
                KEY_MODIFIER_COMMAND,
                (event) => {
                    if (!isOpenShortcut(event) || !$open()) return false;

                    event.preventDefault();
                    return true;
                },
                COMMAND_PRIORITY_LOW,
            ),
        [editor, $open],
    );

    useEffect(
        () =>
            editor.registerEditableListener((editable) => {
                if (!editable) close(false);
            }),
        [editor, close],
    );

    useEffect(() => {
        if (!isOpen) return;

        inputRef.current?.focus();

        const field = getRichTextField(editor);

        // The toolbar button of this field toggles the panel on click, so its mousedown must not close it first.
        const isOwnToggle = (target: EventTarget | null) => {
            const toggle = target instanceof Element ? target.closest(TOGGLE_SELECTOR) : null;
            return toggle !== null && Boolean(field?.contains(toggle));
        };

        const handleMouseDown = (event: MouseEvent) => {
            if (!panelRef.current?.contains(event.target as Node) && !isOwnToggle(event.target)) close(false);
        };

        // Tab (or a programmatic focus) out of the field must not leave an orphan panel that keeps
        // IS_FIELD_FOCUS_HELD_COMMAND true and so holds back the blur of the form.
        const handleFocusOut = (event: FocusEvent) => {
            if (
                event.relatedTarget instanceof Node &&
                !field?.contains(event.relatedTarget) &&
                !panelRef.current?.contains(event.relatedTarget)
            )
                close(false);
        };

        // Capture phase, so that parents that stop propagation do not keep the panel open.
        document.addEventListener('mousedown', handleMouseDown, true);
        field?.addEventListener('focusout', handleFocusOut);
        return () => {
            document.removeEventListener('mousedown', handleMouseDown, true);
            field?.removeEventListener('focusout', handleFocusOut);
        };
    }, [isOpen, close, editor]);

    if (!isOpen) return null;

    return (
        <LinkPanel
            panelRef={panelRef}
            inputRef={inputRef}
            url={url}
            error={error}
            isInsideLink={isInsideLink}
            onUrlChange={(value) => {
                setUrl(value);
                setError(null);
            }}
            onApply={apply}
            onRemove={remove}
            onCancel={() => close(true)}
        />
    );
};
