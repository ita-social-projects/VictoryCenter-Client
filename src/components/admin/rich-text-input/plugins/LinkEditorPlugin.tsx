import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $createLinkNode, $isLinkNode, $toggleLink, LinkNode } from '@lexical/link';
import { $findMatchingParent } from '@lexical/utils';
import {
    $createParagraphNode,
    $createTextNode,
    $getNodeByKey,
    $getRoot,
    $getSelection,
    $isElementNode,
    $isRangeSelection,
    $isTextNode,
    $setSelection,
    BaseSelection,
    COMMAND_PRIORITY_LOW,
    KEY_MODIFIER_COMMAND,
    PointType,
    RangeSelection,
    createCommand,
} from 'lexical';
import { Button } from '@/components/admin/button/Button';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { $getRichTextContent } from '@/utils/functions/rich-text-content/rich-text-content';
import {
    isSafeLinkUrl,
    LINK_ATTRIBUTES,
    LINK_REL,
    LINK_TARGET,
    normalizeLinkUrl,
} from '@/utils/functions/link-url/link-url';
import { getRichTextField, IS_FIELD_FOCUS_HELD_COMMAND } from './FocusPlugin';
import styles from '../RichTextInput.module.scss';

const TEXT = COMMON_TEXT_ADMIN.RICH_TEXT.LINK;

export const OPEN_LINK_EDITOR_COMMAND = createCommand<void>('OPEN_LINK_EDITOR_COMMAND');
/** Opens the panel, or closes it when it is open (the toolbar button). */
export const TOGGLE_LINK_EDITOR_COMMAND = createCommand<void>('TOGGLE_LINK_EDITOR_COMMAND');

/** Marks the toolbar button that toggles the panel; a mousedown on it is not an outside click. */
const TOGGLE_SELECTOR = '[data-link-editor-toggle]';

/** The link that contains the anchor or the focus of the selection, if any. */
export const $getSelectedLinkNode = (selection: BaseSelection | null): LinkNode | null => {
    if (!$isRangeSelection(selection)) return null;

    return (
        $findMatchingParent(selection.anchor.getNode(), $isLinkNode) ??
        $findMatchingParent(selection.focus.getNode(), $isLinkNode)
    );
};

// The content may have changed while the panel was open (e.g. a form reset), so the point must still exist.
const $clampPoint = (point: PointType): boolean => {
    const node = $getNodeByKey(point.key);

    if (point.type === 'text' && $isTextNode(node)) {
        point.set(point.key, Math.min(point.offset, node.getTextContentSize()), 'text');
        return true;
    }

    if (point.type === 'element' && $isElementNode(node)) {
        point.set(point.key, Math.min(point.offset, node.getChildrenSize()), 'element');
        return true;
    }

    return false;
};

const $restoreSelection = (saved: BaseSelection | null): RangeSelection => {
    const selection = $isRangeSelection(saved) ? saved.clone() : null;

    if (selection && $clampPoint(selection.anchor) && $clampPoint(selection.focus)) {
        $setSelection(selection);
        return selection;
    }

    const root = $getRoot();
    if (root.isEmpty()) root.append($createParagraphNode());
    return root.selectEnd();
};

const $unlink = (selection: RangeSelection) => {
    const link = selection.isCollapsed() ? $getSelectedLinkNode(selection) : null;

    if (!link) {
        $toggleLink(null);
        return;
    }

    link.getChildren().forEach((child) => link.insertBefore(child));
    link.remove();
};

const isOpenShortcut = ({ ctrlKey, metaKey, altKey, key, code }: KeyboardEvent) =>
    (ctrlKey || metaKey) && !altKey && (key.toLowerCase() === 'k' || code === 'KeyK');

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
    const inputId = useId();
    const errorId = useId();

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

        runOnSavedSelection((selection) => {
            if (!selection.isCollapsed()) {
                $toggleLink(href, LINK_ATTRIBUTES);
                return null;
            }

            const existingLink = $getSelectedLinkNode(selection);
            if (existingLink) {
                existingLink.setURL(href).setTarget(LINK_TARGET).setRel(LINK_REL);
                return null;
            }

            const text = url.trim();
            if (enforceMaxLength && $getRichTextContent().length + text.length > maxLength) {
                return TEXT.getMaxLengthError(maxLength);
            }

            const linkNode = $createLinkNode(href, LINK_ATTRIBUTES).append($createTextNode(text));
            selection.insertNodes([linkNode]);
            linkNode.selectNext(0, 0);
            return null;
        });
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

        // The toolbar button of this field toggles the panel on click, so its mousedown must not close it first.
        const isOwnToggle = (target: EventTarget | null) => {
            const toggle = target instanceof Element ? target.closest(TOGGLE_SELECTOR) : null;
            return toggle !== null && Boolean(getRichTextField(editor)?.contains(toggle));
        };

        const handleMouseDown = (event: MouseEvent) => {
            if (!panelRef.current?.contains(event.target as Node) && !isOwnToggle(event.target)) close(false);
        };

        // Capture phase, so that parents that stop propagation do not keep the panel open.
        document.addEventListener('mousedown', handleMouseDown, true);
        return () => document.removeEventListener('mousedown', handleMouseDown, true);
    }, [isOpen, close, editor]);

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        // Enter or Escape during IME composition commits or cancels the composed text.
        if (event.nativeEvent.isComposing) return;

        if (event.key === 'Enter') {
            // Stops the implicit submission of a parent form.
            event.preventDefault();
            apply();
        } else if (event.key === 'Escape') {
            // Keeps a parent Modal (which closes on Escape through a document listener) open.
            event.preventDefault();
            event.stopPropagation();
            event.nativeEvent.stopImmediatePropagation();
            close(true);
        }
    };

    if (!isOpen) return null;

    return (
        <div ref={panelRef} className={styles['link-panel']} role="dialog" aria-label={TEXT.PANEL}>
            <label htmlFor={inputId} className={styles['link-panel__label']}>
                {TEXT.URL_LABEL}
            </label>
            <input
                ref={inputRef}
                id={inputId}
                type="url"
                className={styles['link-panel__input']}
                value={url}
                placeholder={TEXT.URL_PLACEHOLDER}
                onChange={(event) => {
                    setUrl(event.target.value);
                    setError(null);
                }}
                onKeyDown={handleKeyDown}
                aria-invalid={error !== null}
                aria-describedby={error ? errorId : undefined}
                autoComplete="off"
                spellCheck={false}
            />
            {error && (
                <span id={errorId} className={styles['link-panel__error']} role="alert">
                    {error}
                </span>
            )}
            <div className={styles['link-panel__actions']}>
                <Button buttonStyle="primary" onClick={apply}>
                    {TEXT.APPLY}
                </Button>
                {isInsideLink && (
                    <Button buttonStyle="secondary" onClick={remove}>
                        {TEXT.REMOVE}
                    </Button>
                )}
                <Button buttonStyle="secondary" onClick={() => close(true)}>
                    {TEXT.CANCEL}
                </Button>
            </div>
        </div>
    );
};
