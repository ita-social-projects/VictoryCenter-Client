import { $createLinkNode, $isLinkNode, $toggleLink, LinkNode } from '@lexical/link';
import { $findMatchingParent, $unwrapNode } from '@lexical/utils';
import {
    $createParagraphNode,
    $createTextNode,
    $getNodeByKey,
    $getRoot,
    $isElementNode,
    $isRangeSelection,
    $isTextNode,
    $setSelection,
    BaseSelection,
    PointType,
    RangeSelection,
} from 'lexical';
import { $getRichTextContent } from '@/utils/functions/rich-text-content/rich-text-content';
import { getLinkAttributes } from '@/utils/functions/link-url/link-url';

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

export const $restoreSelection = (saved: BaseSelection | null): RangeSelection => {
    const selection = $isRangeSelection(saved) ? saved.clone() : null;

    if (selection && $clampPoint(selection.anchor) && $clampPoint(selection.focus)) {
        $setSelection(selection);
        return selection;
    }

    const root = $getRoot();
    if (root.isEmpty()) root.append($createParagraphNode());
    return root.selectEnd();
};

export const $unlink = (selection: RangeSelection): void => {
    const link = selection.isCollapsed() ? $getSelectedLinkNode(selection) : null;

    if (!link) {
        $toggleLink(null);
        return;
    }

    $unwrapNode(link);
};

export type ApplyLinkResult = 'ok' | 'max-length';

export const $applyLink = (
    selection: RangeSelection,
    href: string,
    rawText: string,
    { maxLength, enforceMaxLength }: { maxLength: number; enforceMaxLength: boolean },
): ApplyLinkResult => {
    const attributes = getLinkAttributes(href);

    if (!selection.isCollapsed()) {
        $toggleLink(href, attributes);
        return 'ok';
    }

    const existingLink = $getSelectedLinkNode(selection);
    if (existingLink) {
        existingLink
            .setURL(href)
            .setTarget(attributes.target ?? null)
            .setRel(attributes.rel ?? null);
        return 'ok';
    }

    const text = rawText.trim();
    if (enforceMaxLength && $getRichTextContent().length + text.length > maxLength) return 'max-length';

    const linkNode = $createLinkNode(href, attributes).append($createTextNode(text));
    selection.insertNodes([linkNode]);
    linkNode.selectNext(0, 0);
    return 'ok';
};
