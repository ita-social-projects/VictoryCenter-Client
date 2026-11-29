import { useEffect } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
    $getRoot,
    $getSelection,
    $isElementNode,
    $isRangeSelection,
    $isTextNode,
    ElementNode,
    LexicalEditor,
    LexicalNode,
    TextNode,
} from 'lexical';
import { endsWithSpace, normalizeSpaces, startsWithSpace } from '@/utils/functions/normalize-spaces/normalize-spaces';

const isFirstTextNodeInField = (node: TextNode) => node.is($getRoot().getFirstDescendant());

const $isInlineElement = (node: LexicalNode | null): node is ElementNode => $isElementNode(node) && node.isInline();

type Direction = 'previous' | 'next';

/**
 * Finds the neighbouring text node in document order within the same block, stepping into and out of
 * inline elements such as links. Any other node (a line break, a block boundary) ends the text run.
 * Mirrors normalize-html.ts, which treats links and formatting as inline when collapsing spaces.
 */
const $getAdjacentTextNode = (node: TextNode, direction: Direction): TextNode | null => {
    let current: LexicalNode = node;

    for (;;) {
        let candidate: LexicalNode | null =
            direction === 'next' ? current.getNextSibling() : current.getPreviousSibling();

        if (candidate === null) {
            const parent: ElementNode | null = current.getParent();
            if (!$isInlineElement(parent)) return null;
            current = parent;
            continue;
        }

        while ($isInlineElement(candidate)) {
            const child: LexicalNode | null =
                direction === 'next' ? candidate.getFirstChild() : candidate.getLastChild();
            if (child === null) break;
            candidate = child;
        }

        if ($isTextNode(candidate)) return candidate;
        if (!$isInlineElement(candidate)) return null;

        // An empty inline element: step over it.
        current = candidate;
    }
};

const $normalizeTextNode = (node: TextNode) => {
    const text = node.getTextContent();
    const next = $getAdjacentTextNode(node, 'next');
    if (endsWithSpace(text) && next && startsWithSpace(next.getTextContent())) {
        next.markDirty();
    }

    const previous = $getAdjacentTextNode(node, 'previous');
    const stripLeading =
        isFirstTextNodeInField(node) || (previous !== null && endsWithSpace(previous.getTextContent()));
    const normalized = normalizeSpaces(text, stripLeading);

    if (normalized === text) return;

    const selection = $getSelection();
    const pointsInNode = $isRangeSelection(selection)
        ? [selection.anchor, selection.focus].filter((point) => point.key === node.getKey() && point.type === 'text')
        : [];
    const newOffsets = pointsInNode.map((point) => normalizeSpaces(text.slice(0, point.offset), stripLeading).length);

    node.setTextContent(normalized);
    pointsInNode.forEach((point, i) => point.set(node.getKey(), newOffsets[i], 'text'));
};

export const registerSpaceNormalization = (editor: LexicalEditor) =>
    editor.registerNodeTransform(TextNode, $normalizeTextNode);

export const SpaceNormalizationPlugin = () => {
    const [editor] = useLexicalComposerContext();

    useEffect(() => registerSpaceNormalization(editor), [editor]);

    return null;
};
