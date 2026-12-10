import { useEffect, useRef } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
    BLUR_COMMAND,
    COMMAND_PRIORITY_LOW,
    FOCUS_COMMAND,
    $getRoot,
    TextNode,
    LexicalEditor,
    createCommand,
} from 'lexical';

/** Matches the element that wraps the whole field: the toolbar, the link panel and the editor. */
export const RICH_TEXT_FIELD_SELECTOR = '[data-rich-text-root]';

/**
 * Asked when the editor loses the focus to an element outside the field (or to no element).
 * A plugin returns true while its own controls in the field have or are about to take the focus
 * (e.g. the link panel), so the blur is deferred until the focus leaves the field.
 */
export const IS_FIELD_FOCUS_HELD_COMMAND = createCommand<void>('IS_FIELD_FOCUS_HELD_COMMAND');

/** The element that wraps the whole field, or the editor itself when it is used without one. */
export const getRichTextField = (editor: LexicalEditor): HTMLElement | null => {
    const rootElement = editor.getRootElement();
    return rootElement?.closest<HTMLElement>(RICH_TEXT_FIELD_SELECTOR) ?? rootElement;
};

const isInsideField = (editor: LexicalEditor, target: EventTarget | null | undefined) =>
    target instanceof Node && Boolean(getRichTextField(editor)?.contains(target));

export interface FocusPluginProps {
    onFocus?: () => void;
    onBlur?: () => void;
    onFocusChange?: (isFocused: boolean) => void;
    /**
     * If true, automatically trims leading and trailing whitespace from the editor's
     * text content when the input loses focus.
     */
    trimOnBlur?: boolean;
}

/**
 * Focus and blur callbacks for the whole field: moving the focus from the editor to the toolbar or the link panel
 * is not a blur. The blur (trim, onBlur) runs once the focus leaves the field.
 */
export const FocusPlugin = ({ onFocus, onBlur, onFocusChange, trimOnBlur = false }: FocusPluginProps) => {
    const [editor] = useLexicalComposerContext();
    // The latest props, so that a pending blur survives re-renders with new callbacks.
    const props = useRef<FocusPluginProps>({});

    useEffect(() => {
        props.current = { onFocus, onBlur, onFocusChange, trimOnBlur };
    });

    useEffect(() => {
        let isBlurPending = false;

        const trim = () => {
            editor.update(() => {
                const root = $getRoot();
                const textNodes = root.getAllTextNodes() as TextNode[];

                if (textNodes.length === 0) return;

                const first = textNodes[0];
                const firstText = first.getTextContent();
                const trimmedFirst = firstText.replace(/^ +/, '');
                if (trimmedFirst !== firstText) {
                    first.setTextContent(trimmedFirst);
                }
                const last = textNodes[textNodes.length - 1];
                const lastText = last.getTextContent();
                const trimmedLast = lastText.replace(/ +$/, '');
                if (trimmedLast !== lastText) {
                    last.setTextContent(trimmedLast);
                }
            });
        };

        const blur = () => {
            if (props.current.trimOnBlur) trim();

            props.current.onBlur?.();
            props.current.onFocusChange?.(false);
        };

        // A focus or a mousedown outside the field ends a deferred blur.
        const handleDocumentEvent = (event: Event) => {
            if (isInsideField(editor, event.target)) return;

            stopDeferring();
            blur();
        };

        const startDeferring = () => {
            if (isBlurPending) return;

            isBlurPending = true;
            document.addEventListener('focusin', handleDocumentEvent, true);
            document.addEventListener('mousedown', handleDocumentEvent, true);
        };

        const stopDeferring = () => {
            isBlurPending = false;
            document.removeEventListener('focusin', handleDocumentEvent, true);
            document.removeEventListener('mousedown', handleDocumentEvent, true);
        };

        const unregisterFocus = editor.registerCommand(
            FOCUS_COMMAND,
            () => {
                // The focus came back from the toolbar or the link panel, so for the form it never left.
                if (isBlurPending) {
                    stopDeferring();
                    return false;
                }

                props.current.onFocus?.();
                props.current.onFocusChange?.(true);
                return false;
            },
            COMMAND_PRIORITY_LOW,
        );

        const unregisterBlur = editor.registerCommand(
            BLUR_COMMAND,
            (event) => {
                if (
                    isInsideField(editor, event?.relatedTarget) ||
                    editor.dispatchCommand(IS_FIELD_FOCUS_HELD_COMMAND, undefined)
                ) {
                    startDeferring();
                    return false;
                }

                blur();
                return false;
            },
            COMMAND_PRIORITY_LOW,
        );

        return () => {
            stopDeferring();
            unregisterFocus();
            unregisterBlur();
        };
    }, [editor]);

    return null;
};
