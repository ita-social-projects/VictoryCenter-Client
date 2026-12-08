import {
    HippotherapyGalleryCardDto,
    HippotherapyImageValue,
    HippotherapyPageContentDto,
    HippotherapyPageEmbeddedLocalizationDto,
    HippotherapyQuoteContent,
} from '@/types/admin/hippotherapy-page';
import { HippotherapyAbout, HippotherapySwipedCard, Quote } from '@/types/public/hippotherapy-page';
import { getPlainTextFromHtml } from '@/utils/functions/get-plain-text-from-html/get-plain-text-from-html';
import { getImageSrc } from '@/utils/functions/image-helper/image-helper';
import { DEFAULT_LOCALE } from '@/const/common/locales';
import { isSafeLinkUrl, normalizeLinkUrl } from '@/utils/functions/link-url/link-url';

const toPlain = (value: string): string => getPlainTextFromHtml(value).trim();

const toSafeUrl = (url: string | undefined | null): string | undefined => {
    const href = normalizeLinkUrl(url ?? '');
    return href && isSafeLinkUrl(href) ? href : undefined;
};

const getImageUrl = (value: HippotherapyImageValue): string => getImageSrc(value.image);

const hasVisibleText = (value: string | undefined | null): value is string => Boolean(value && toPlain(value));

const resolveText = (localized: string | undefined | null, fallback: string): string =>
    hasVisibleText(localized) ? localized : fallback;

const toQuote = (
    section: HippotherapyQuoteContent,
    localizedQuote?: { quoteText?: string; authorName?: string | null },
): Quote => {
    const quoteText = resolveText(localizedQuote?.quoteText, section.quoteText);
    const authorName = resolveText(localizedQuote?.authorName, section.authorName);

    return {
        text: hasVisibleText(authorName) ? `${quoteText}<br /><br />${authorName}` : quoteText,
        imgURL: getImageUrl(section),
    };
};

const toSwipedCards = (
    cards: HippotherapyGalleryCardDto[],
    localizedCards?: Array<{ description?: string }>,
): HippotherapySwipedCard[] =>
    cards.map((card, index) => ({
        imgURL: getImageUrl(card),
        imgAlternativeText: '',
        text: resolveText(localizedCards?.[index]?.description, card.description),
    }));

const BLOCK_TAGS = new Set(['P', 'DIV']);

const getTextNodes = (root: HTMLElement): Text[] => {
    const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    return nodes;
};

/**
 * Trims leading whitespace from the first text node and trailing whitespace from the last one, descending
 * into inline elements. Text nodes that become empty are removed and trimming continues with the next one.
 * `\s` also matches U+00A0, which the editor emits for repeated spaces and would serialize as `&nbsp;`.
 */
const trimEdgeWhitespace = (group: HTMLElement): void => {
    const trimNodes = (nodes: Text[], pattern: RegExp) => {
        for (const node of nodes) {
            node.data = node.data.replace(pattern, '');
            if (node.data) return;
            node.remove();
        }
    };

    trimNodes(getTextNodes(group), /^\s+/);
    trimNodes(getTextNodes(group).reverse(), /\s+$/);
};

/**
 * Splits rich-text pros into list items. Every `<br>` and every block boundary (`p`/`div`) starts a new item.
 * The HTML is parsed into a detached document, and the inline ancestors of each piece are cloned into its item,
 * so formatting that spans a `<br>` (e.g. `<strong>a<br>b</strong>`) yields balanced HTML per item.
 * Each item is trimmed at its edges (including NBSP and whitespace inside edge inline tags); inner whitespace is kept.
 * Items without visible text are dropped. The returned HTML is sanitized on render by SafeHtml.
 */
const toProsList = (pros: string): string[] => {
    const doc = new DOMParser().parseFromString(pros, 'text/html');
    doc.body.querySelectorAll('script, style').forEach((el) => el.remove());

    const groups: HTMLElement[] = [];
    let current = doc.createElement('div');
    // Clones of the inline ancestors that are already open in the current item, outermost first.
    let openClones: Element[] = [];

    const startNewItem = () => {
        groups.push(current);
        current = doc.createElement('div');
        openClones = [];
    };

    const getInsertionParent = (ancestors: Element[]): Element => {
        for (let depth = openClones.length; depth < ancestors.length; depth++) {
            const clone = ancestors[depth].cloneNode(false) as Element;
            (depth === 0 ? current : openClones[depth - 1]).appendChild(clone);
            openClones.push(clone);
        }

        return ancestors.length ? openClones[ancestors.length - 1] : current;
    };

    const walk = (node: Node, ancestors: Element[]) => {
        node.childNodes.forEach((child) => {
            if (child.nodeType === Node.TEXT_NODE) {
                getInsertionParent(ancestors).appendChild(child.cloneNode());
                return;
            }

            if (child.nodeType !== Node.ELEMENT_NODE) return;

            const element = child as Element;

            if (element.tagName === 'BR') {
                startNewItem();
            } else if (BLOCK_TAGS.has(element.tagName)) {
                startNewItem();
                walk(element, ancestors);
                startNewItem();
            } else if (element.hasChildNodes()) {
                walk(element, [...ancestors, element]);
                // Leaving the element: later siblings must not be appended into its clone.
                openClones = openClones.slice(0, ancestors.length);
            } else {
                getInsertionParent(ancestors).appendChild(element.cloneNode(false));
            }
        });
    };

    walk(doc.body, []);
    groups.push(current);

    groups.forEach(trimEdgeWhitespace);

    return groups.filter((group) => group.textContent).map((group) => group.innerHTML);
};

const getActiveLocalization = (
    localizations: HippotherapyPageEmbeddedLocalizationDto[] | undefined | null,
    languageCode: string,
): HippotherapyPageEmbeddedLocalizationDto | null => {
    if (!localizations || !Array.isArray(localizations)) return null;
    const target = languageCode.toLowerCase();
    return localizations.find((loc) => loc.localizationInfoDto?.code?.toLowerCase() === target) ?? null;
};

export const mapHippotherapyPageToAbout = (
    dto: HippotherapyPageContentDto,
    languageCode: string = DEFAULT_LOCALE,
): HippotherapyAbout => {
    const isDefault = languageCode.toLowerCase() === DEFAULT_LOCALE.toLowerCase();
    const activeLoc = isDefault ? null : getActiveLocalization(dto.localizations, languageCode);

    return {
        introSection: {
            imgURL: getImageUrl(dto.introSection),
            title: resolveText(activeLoc?.introSection?.title, dto.introSection.title),
            description: resolveText(activeLoc?.introSection?.description, dto.introSection.description),
        },
        descriptionSection: {
            title: resolveText(activeLoc?.descriptionSection?.title, dto.descriptionSection.title),
            text: resolveText(activeLoc?.descriptionSection?.description, dto.descriptionSection.description),
        },
        quoteSection: toQuote(dto.quoteSection, activeLoc?.quoteSection ?? undefined),
        hippoventionSection: {
            title: resolveText(activeLoc?.hippoventionSection?.title, dto.hippoventionSection.title),
            text: resolveText(activeLoc?.hippoventionSection?.description, dto.hippoventionSection.description),
        },
        hippoventionCenterSection: {
            title: resolveText(activeLoc?.hippoventionCenterSection?.title, dto.hippoventionCenterSection.title),
            imgURL: getImageUrl(dto.hippoventionCenterSection),
            imgAlternativeText: '',
            pros: toProsList(
                resolveText(activeLoc?.hippoventionCenterSection?.pros, dto.hippoventionCenterSection.pros),
            ),
            text: resolveText(
                activeLoc?.hippoventionCenterSection?.description,
                dto.hippoventionCenterSection.description,
            ),
        },
        advantagesSection: {
            title: resolveText(activeLoc?.advantagesSection?.title, dto.advantagesSection.title),
            advantages: toSwipedCards(dto.advantagesSection.cards, activeLoc?.advantagesSection?.cards),
        },
        analysisSection: {
            title: resolveText(activeLoc?.analysisSection?.title, dto.analysisSection.title),
            text: resolveText(activeLoc?.analysisSection?.description, dto.analysisSection.description),
        },
        researchSection: {
            title: resolveText(activeLoc?.scientificReferencesSection?.title, dto.scientificReferencesSection.title),
            description: resolveText(
                activeLoc?.scientificReferencesSection?.description,
                dto.scientificReferencesSection.description,
            ),
            researches: dto.scientificReferencesSection.scientificReferences.map((reference) => {
                const localizedRef = activeLoc?.scientificReferencesSection?.references?.find(
                    (r) => r.referenceId === reference.id,
                );

                return {
                    text: resolveText(localizedRef?.name, reference.name),
                    url: toSafeUrl(reference.url),
                };
            }),
        },
        anotherQuoteSection: toQuote(dto.anotherQuoteSection, activeLoc?.anotherQuoteSection ?? undefined),
        participantsSection: {
            title: resolveText(activeLoc?.participantsSection?.title, dto.participantsSection.title),
            participants: toSwipedCards(dto.participantsSection.cards, activeLoc?.participantsSection?.cards),
        },
        ethicsSection: {
            title: resolveText(activeLoc?.ethicsSection?.title, dto.ethicsSection.title),
            imgURL: getImageUrl(dto.ethicsSection),
            imgAlternativeText: '',
            text: resolveText(activeLoc?.ethicsSection?.description, dto.ethicsSection.description),
            principles: dto.ethicsSection.principles.map((principle) => {
                const localizedRef = activeLoc?.ethicsSection?.principles?.find((p) => p.principleId === principle.id);
                return {
                    id: principle.id ?? -1,
                    text: resolveText(localizedRef?.text, principle.text),
                };
            }),
        },
    };
};
