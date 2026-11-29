import { useEffect, useRef } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $generateNodesFromDOM, $generateHtmlFromNodes } from '@lexical/html';
import { $getRoot, $insertNodes } from 'lexical';
import { normalizeRichTextHtmlForComparison } from '@/utils/functions/normalize-html/normalize-html';
import { sanitizeHtml } from './htmlSanitizer';

export interface InitialValuePluginProps {
    value: string;
}

export const InitialValuePlugin = ({ value }: InitialValuePluginProps) => {
    const [editor] = useLexicalComposerContext();
    const isFirstRender = useRef(true);
    const lastValue = useRef(value);

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            lastValue.current = value;
            return;
        }

        if (lastValue.current === value) {
            return;
        }

        const currentHtmlRaw = editor.getEditorState().read(() => {
            return $generateHtmlFromNodes(editor);
        });

        const nextHtml = sanitizeHtml(value);
        // The shared normalizer keeps meaningful spaces between inline elements ("</a> <a>", "</strong> <em>").
        // Trailing whitespace is kept too, so that resetting "abc " to "abc" updates the editor.
        const toComparable = (html: string) =>
            normalizeRichTextHtmlForComparison(html, { keepTrailingWhitespace: true });

        if (toComparable(sanitizeHtml(currentHtmlRaw)) === toComparable(nextHtml)) {
            lastValue.current = value;
            return;
        }

        lastValue.current = value;

        editor.update(
            () => {
                const root = $getRoot();

                const parser = new DOMParser();
                const dom = parser.parseFromString(nextHtml || '<p></p>', 'text/html');
                const nodes = $generateNodesFromDOM(editor, dom);

                root.clear();
                $insertNodes(nodes);
            },
            { tag: 'external-value' },
        );
    }, [editor, value]);

    return null;
};
