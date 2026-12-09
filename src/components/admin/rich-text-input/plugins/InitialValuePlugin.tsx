import { useEffect, useRef } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $generateNodesFromDOM, $generateHtmlFromNodes } from '@lexical/html';
import { $getRoot, $insertNodes } from 'lexical';
import { normalizeRichTextHtmlForComparison } from '@/utils/functions/normalize-html/normalize-html';
import { sanitizeHtml } from './htmlSanitizer';
import { ALLOW_LINKS_BY_DEFAULT } from '@/utils/functions/rich-text-policy/rich-text-policy';

export interface InitialValuePluginProps {
    value: string;
    allowLinks?: boolean;
    lastEmittedValue: React.RefObject<string>;
}

export const InitialValuePlugin = ({
    value,
    allowLinks = ALLOW_LINKS_BY_DEFAULT,
    lastEmittedValue,
}: InitialValuePluginProps) => {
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

        if (lastEmittedValue.current === value) {
            lastValue.current = value;
            return;
        }

        const currentHtmlRaw = editor.getEditorState().read(() => {
            return $generateHtmlFromNodes(editor);
        });

        const nextHtml = sanitizeHtml(value, { allowLinks });
        // The shared normalizer keeps meaningful spaces between inline elements ("</a> <a>", "</strong> <em>").
        // Trailing whitespace is kept too, so that resetting "abc " to "abc" updates the editor.
        const toComparable = (html: string) =>
            normalizeRichTextHtmlForComparison(html, { keepTrailingWhitespace: true });

        if (toComparable(sanitizeHtml(currentHtmlRaw, { allowLinks })) === toComparable(nextHtml)) {
            lastValue.current = value;
            lastEmittedValue.current = value;
            return;
        }

        lastValue.current = value;
        lastEmittedValue.current = value;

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
    }, [editor, value, allowLinks, lastEmittedValue]);

    return null;
};
