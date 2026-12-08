import { useEffect } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $generateNodesFromDOM } from '@lexical/html';
import { $toggleLink } from '@lexical/link';
import {
    $addUpdateTag,
    $createLineBreakNode,
    $getSelection,
    $isElementNode,
    $isRangeSelection,
    COMMAND_PRIORITY_HIGH,
    ElementNode,
    LexicalEditor,
    LexicalNode,
    PASTE_COMMAND,
    PASTE_TAG,
    RangeSelection,
} from 'lexical';
import {
    enforceSafeAnchors,
    isSafeLinkUrl,
    getLinkAttributes,
    normalizeLinkUrl,
    unwrapAnchors,
} from '@/utils/functions/link-url/link-url';
import { ALLOW_LINKS_BY_DEFAULT } from '@/utils/functions/rich-text-policy/rich-text-policy';

const NON_CONTENT_ELEMENTS = 'script, style, template, noscript, meta, title';

const $isBlockNode = (node: LexicalNode | undefined): node is ElementNode => $isElementNode(node) && !node.isInline();

const $toInlineNodes = (nodes: LexicalNode[]): LexicalNode[] =>
    nodes.flatMap((node, index) => {
        const lineBreak =
            index > 0 && ($isBlockNode(node) || $isBlockNode(nodes[index - 1])) ? [$createLineBreakNode()] : [];
        return [...lineBreak, ...($isBlockNode(node) ? $toInlineNodes(node.getChildren()) : [node])];
    });

const WHITESPACE = /\s/;
// Only text that is clearly a link: any word with a dot ("e.g.", "end.", "file.txt") would look like a host.
const EXPLICIT_LINK = /^(?:https?:\/\/|mailto:|tel:|www\.)/i;

/** The safe link for pasted text that is one explicit URL (with a scheme, or starting with "www."), else null. */
const getPastedLinkUrl = (text: string | undefined): string | null => {
    const value = text?.trim() ?? '';
    if (!value || WHITESPACE.test(value) || !EXPLICIT_LINK.test(value)) return null;

    // "www.example.com" gets https:// in front.
    const href = normalizeLinkUrl(value);
    return isSafeLinkUrl(href) ? href : null;
};

/** Pasting a URL onto selected text links that text, like the paste handler of Lexical's LinkPlugin. */
const $linkSelection = (selection: RangeSelection, text: string | undefined): boolean => {
    const href = selection.isCollapsed() ? null : getPastedLinkUrl(text);
    if (!href) return false;

    $toggleLink(href, getLinkAttributes(href));
    return true;
};

/**
 * Clipboard HTML in an inert document. Styles are kept on purpose: Lexical reads font-weight/font-style from them
 * (Google Docs wraps everything in <b style="font-weight:normal">). Only links are validated; the editor
 * creates registered node types only, and OnChangePlugin sanitizes what the editor emits.
 */
const parseClipboardHtml = (html: string, allowLinks: boolean): Document => {
    const dom = new DOMParser().parseFromString(html, 'text/html');
    dom.body.querySelectorAll(NON_CONTENT_ELEMENTS).forEach((element) => element.remove());

    if (allowLinks) {
        enforceSafeAnchors(dom.body);
    } else {
        unwrapAnchors(dom.body);
    }

    return dom;
};

export interface PastePluginOptions {
    allowLinks?: boolean;
}

export const registerPaste = (
    editor: LexicalEditor,
    { allowLinks = ALLOW_LINKS_BY_DEFAULT }: PastePluginOptions = {},
) =>
    editor.registerCommand(
        PASTE_COMMAND,
        (event) => {
            const selection = $getSelection();
            const clipboardData = 'clipboardData' in event ? event.clipboardData : null;
            const html = clipboardData?.getData('text/html');
            const text = clipboardData?.getData('text/plain');

            if (!$isRangeSelection(selection) || (!html && !text)) {
                return false;
            }

            event.preventDefault();
            $addUpdateTag(PASTE_TAG);

            if (allowLinks && $linkSelection(selection, text)) {
                return true;
            }

            if (html && html !== text) {
                const dom = parseClipboardHtml(html, allowLinks);
                selection.insertNodes($toInlineNodes($generateNodesFromDOM(editor, dom)));
            } else if (text) {
                selection.insertRawText(text);
            }

            return true;
        },
        COMMAND_PRIORITY_HIGH,
    );

export const PastePlugin = ({ allowLinks = ALLOW_LINKS_BY_DEFAULT }: PastePluginOptions = {}) => {
    const [editor] = useLexicalComposerContext();

    useEffect(() => registerPaste(editor, { allowLinks }), [editor, allowLinks]);

    return null;
};
