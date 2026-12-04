import React, { useCallback, useEffect, useState } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
    $getSelection,
    $isRangeSelection,
    FORMAT_TEXT_COMMAND,
    SELECTION_CHANGE_COMMAND,
    COMMAND_PRIORITY_CRITICAL,
    $createLineBreakNode,
} from 'lexical';
import cn from 'classnames';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { TOGGLE_LINK_EDITOR_COMMAND } from './LexicalEditPlugin/LinkEditorPlugin';
import { $getSelectedLinkNode } from './LexicalEditPlugin/link-commands';
import styles from '../RichTextInput.module.scss';
import { ReactComponent as LinkIcon } from '@/assets/icons/text-link.svg';
import { ALLOW_LINKS_BY_DEFAULT } from '@/utils/functions/rich-text-policy/rich-text-policy';

const TEXT = COMMON_TEXT_ADMIN.RICH_TEXT;

// Keeps the focus (and the selection) in the editor or the link panel when a button is clicked.
const keepFocus = (event: React.MouseEvent) => event.preventDefault();

export interface ToolbarPluginProps {
    disabled?: boolean;
    hidden?: boolean;
    showLink?: boolean;
}

export const ToolbarPlugin = ({
    disabled = false,
    hidden = false,
    showLink = ALLOW_LINKS_BY_DEFAULT,
}: ToolbarPluginProps) => {
    const [editor] = useLexicalComposerContext();
    const [isBold, setIsBold] = useState(false);
    const [isItalic, setIsItalic] = useState(false);
    const [isLink, setIsLink] = useState(false);

    const updateToolbar = useCallback(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
            setIsBold(selection.hasFormat('bold'));
            setIsItalic(selection.hasFormat('italic'));
        }
        setIsLink($getSelectedLinkNode(selection) !== null);
    }, []);

    useEffect(() => {
        return editor.registerCommand(
            SELECTION_CHANGE_COMMAND,
            () => {
                updateToolbar();
                return false;
            },
            COMMAND_PRIORITY_CRITICAL,
        );
    }, [editor, updateToolbar]);

    useEffect(() => {
        return editor.registerUpdateListener(({ editorState }) => {
            editorState.read(() => {
                updateToolbar();
            });
        });
    }, [editor, updateToolbar]);

    const formatBold = useCallback(() => {
        editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold');
    }, [editor]);

    const formatItalic = useCallback(() => {
        editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'italic');
    }, [editor]);

    const toggleLinkEditor = useCallback(() => {
        editor.dispatchCommand(TOGGLE_LINK_EDITOR_COMMAND, undefined);
    }, [editor]);

    const insertLineBreak = useCallback(() => {
        editor.update(() => {
            const selection = $getSelection();
            if ($isRangeSelection(selection)) {
                selection.insertNodes([$createLineBreakNode()]);
            }
        });
    }, [editor]);

    if (hidden) {
        return null;
    }

    return (
        <div className={styles.toolbar}>
            <button
                type="button"
                className={cn(styles['toolbar-btn'], {
                    [styles['toolbar-btn-active']]: isBold,
                })}
                onMouseDown={keepFocus}
                onClick={formatBold}
                disabled={disabled}
                aria-label={TEXT.BOLD}
                aria-pressed={isBold}
                title={TEXT.BOLD_HINT}
            >
                <strong>B</strong>
            </button>
            <button
                type="button"
                className={cn(styles['toolbar-btn'], {
                    [styles['toolbar-btn-active']]: isItalic,
                })}
                onMouseDown={keepFocus}
                onClick={formatItalic}
                disabled={disabled}
                aria-label={TEXT.ITALIC}
                aria-pressed={isItalic}
                title={TEXT.ITALIC_HINT}
            >
                <em>I</em>
            </button>
            <button
                type="button"
                className={styles['toolbar-btn']}
                onMouseDown={keepFocus}
                onClick={insertLineBreak}
                disabled={disabled}
                aria-label={TEXT.LINE_BREAK}
                title={TEXT.LINE_BREAK}
            >
                ↵
            </button>
            {showLink && (
                <button
                    type="button"
                    className={cn(styles['toolbar-btn'], { [styles['toolbar-btn-active']]: isLink })}
                    onMouseDown={keepFocus}
                    onClick={toggleLinkEditor}
                    disabled={disabled}
                    aria-label={TEXT.LINK.BUTTON}
                    aria-pressed={isLink}
                    data-link-editor-toggle
                    title={TEXT.LINK.BUTTON_HINT}
                >
                    <LinkIcon aria-hidden="true" focusable="false" />
                </button>
            )}
        </div>
    );
};
