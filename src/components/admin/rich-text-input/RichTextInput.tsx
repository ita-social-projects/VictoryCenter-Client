import { useState, useCallback, useMemo, useRef } from 'react';
import cn from 'classnames';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { LinkNode } from '@lexical/link';
import { $generateNodesFromDOM } from '@lexical/html';
import { $getRoot, $insertNodes, LexicalEditor, $setSelection } from 'lexical';
import { ReactComponent as RemoveIcon } from '@/assets/icons/remove-query.svg';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import styles from './RichTextInput.module.scss';
import {
    MaxLengthPlugin,
    OnChangePlugin,
    FocusPlugin,
    ToolbarPlugin,
    InitialValuePlugin,
    EnterKeyPlugin,
    EditablePlugin,
    SpaceNormalizationPlugin,
    PastePlugin,
    LinkEditorPlugin,
    HTML_EXPORT_CONFIG,
} from './plugins';
import { ALLOW_LINKS_BY_DEFAULT } from '@/utils/functions/rich-text-policy/rich-text-policy';
import { sanitizeHtml } from './plugins/htmlSanitizer';

export interface RichTextInputProps {
    value: string;
    onChange: (value: string) => void;
    onBlur?: () => void;
    onFocus?: () => void;
    name: string;
    id: string;
    maxLength: number;
    disabled?: boolean;
    hideToolbar?: boolean;
    placeholder?: string;
    className?: string;
    hasError?: boolean;
    /**
     * If true, automatically trims leading and trailing whitespace from the editor's
     * text content when the input loses focus.
     */
    trimOnBlur?: boolean;
    /**
     * If true, collapses consecutive spaces while typing, drops spaces at the start of the field
     * and excludes trailing spaces from the counter.
     */
    normalizeSpaces?: boolean;
    /** If true, prevents the editor value from exceeding maxLength. */
    enforceMaxLength?: boolean;
    showCounter?: boolean;
    allowLinks?: boolean;
    onLengthChange?: (length: number) => void;
}

const theme = {
    paragraph: styles.paragraph,
    text: {
        bold: styles['text-bold'],
        italic: styles['text-italic'],
    },
    link: styles.link,
};

const NODES = [LinkNode];

export const isRichTextEmpty = (html?: string | null): boolean =>
    !html ||
    html
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;|\u200B/g, ' ')
        .trim() === '';

export const normalizeRichText = (html?: string | null): string => (isRichTextEmpty(html) ? '' : (html as string));

export const RichTextInput = ({
    value,
    onChange,
    onBlur,
    onFocus,
    id,
    maxLength,
    disabled = false,
    hideToolbar = false,
    placeholder = COMMON_TEXT_ADMIN.INPUT.ENTER_TEXT_PLACEHOLDER,
    className,
    hasError = false,
    trimOnBlur = false,
    normalizeSpaces = false,
    enforceMaxLength = true,
    showCounter = true,
    allowLinks = ALLOW_LINKS_BY_DEFAULT,
    onLengthChange,
}: RichTextInputProps) => {
    const [isFocused, setIsFocused] = useState(false);
    const [currentLength, setCurrentLength] = useState(0);

    const handleFocusChange = useCallback((focused: boolean) => {
        setIsFocused(focused);
    }, []);

    const handleLengthChange = useCallback(
        (length: number) => {
            setCurrentLength(length);
            onLengthChange?.(length);
        },
        [onLengthChange],
    );

    const showClearButton = isFocused && !isRichTextEmpty(value) && !disabled;

    const initialValueRef = useRef(value);

    const lastEmittedValue = useRef(value);

    const handleChange = useCallback(
        (html: string) => {
            const nextValue = normalizeRichText(html);
            lastEmittedValue.current = nextValue;
            onChange(nextValue);
        },
        [onChange],
    );

    const initialConfig = useMemo(
        () => ({
            namespace: 'RichTextInput-' + id,
            theme,
            nodes: NODES,
            html: HTML_EXPORT_CONFIG,
            onError: () => {},
            editable: !disabled,
            editorState: (editor: LexicalEditor) => {
                const initialHtml = sanitizeHtml(initialValueRef.current, { allowLinks });
                if (initialHtml) {
                    const parser = new DOMParser();
                    const dom = parser.parseFromString(initialHtml, 'text/html');
                    const nodes = $generateNodesFromDOM(editor, dom);
                    const root = $getRoot();
                    root.clear();
                    $insertNodes(nodes);
                    $setSelection(null);
                }
            },
        }),
        [id, disabled, allowLinks],
    );

    return (
        <div
            // FocusPlugin treats the toolbar and the link panel inside this element as part of the field.
            data-rich-text-root
            className={cn(styles.root, {
                [styles['root--disabled']]: disabled,
                [styles['root--focused']]: isFocused && !disabled,
            })}
        >
            <LexicalComposer initialConfig={initialConfig}>
                <ToolbarPlugin disabled={disabled} hidden={hideToolbar} showLink={allowLinks} />
                {allowLinks && <LinkEditorPlugin maxLength={maxLength} enforceMaxLength={enforceMaxLength} />}
                <div className={styles['editor-container']}>
                    <RichTextPlugin
                        contentEditable={
                            <ContentEditable
                                id={id}
                                className={cn(styles.field, className)}
                                aria-label={COMMON_TEXT_ADMIN.RICH_TEXT.EDITOR}
                                aria-disabled={disabled}
                                tabIndex={disabled ? -1 : undefined}
                            />
                        }
                        placeholder={<div className={styles.placeholder}>{placeholder}</div>}
                        ErrorBoundary={LexicalErrorBoundary}
                    />
                </div>
                <HistoryPlugin />
                <OnChangePlugin onChange={handleChange} allowLinks={allowLinks} />
                <MaxLengthPlugin
                    maxLength={maxLength}
                    onLengthChange={handleLengthChange}
                    enforceMaxLength={enforceMaxLength}
                    ignoreTrailingWhitespace={normalizeSpaces}
                />
                {normalizeSpaces && <SpaceNormalizationPlugin />}
                <FocusPlugin
                    onFocus={onFocus}
                    onBlur={onBlur}
                    onFocusChange={handleFocusChange}
                    trimOnBlur={trimOnBlur}
                />
                <InitialValuePlugin value={value} allowLinks={allowLinks} lastEmittedValue={lastEmittedValue} />
                <EditablePlugin disabled={disabled} />
                <EnterKeyPlugin />
                <PastePlugin allowLinks={allowLinks} />
            </LexicalComposer>
            <div className={styles.footer}>
                <button
                    type="button"
                    className={cn(styles['clear-button'], {
                        [styles['clear-button--hidden']]: !showClearButton,
                        [styles['clear-button--error']]: hasError,
                    })}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onChange('')}
                    aria-label="Clear input"
                    tabIndex={showClearButton ? 0 : -1}
                    disabled={!showClearButton}
                >
                    <RemoveIcon />
                </button>
                {showCounter && (
                    <output className={styles.counter}>
                        {currentLength}/{maxLength}
                    </output>
                )}
            </div>
        </div>
    );
};
