import { useEffect, useRef } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $generateHtmlFromNodes } from '@lexical/html';
import { sanitizeHtml } from './htmlSanitizer';
import { ALLOW_LINKS_BY_DEFAULT } from '@/utils/functions/rich-text-policy/rich-text-policy';

export interface OnChangePluginProps {
    onChange: (html: string) => void;
    allowLinks?: boolean;
}

export const OnChangePlugin = ({ onChange, allowLinks = ALLOW_LINKS_BY_DEFAULT }: OnChangePluginProps) => {
    const [editor] = useLexicalComposerContext();
    const isFirstRender = useRef(true);

    useEffect(() => {
        return editor.registerUpdateListener(({ editorState, dirtyElements, dirtyLeaves, tags }) => {
            if (isFirstRender.current) {
                isFirstRender.current = false;
                return;
            }

            if (tags.has('external-value')) return;

            if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;

            editorState.read(() => {
                const rawHtml = $generateHtmlFromNodes(editor);
                const cleanHtml = sanitizeHtml(rawHtml, { allowLinks });
                onChange(cleanHtml);
            });
        });
    }, [editor, onChange, allowLinks]);

    return null;
};
