import { HippotherapyEthicsPrinciple, HippotherapyPageLocalizedPartial } from '@/types/admin/hippotherapy-page';
import { LocalizationInfo } from '@/types/common/language';

export interface PublicHippotherapyLocalizationDto extends HippotherapyPageLocalizedPartial {
    entityId?: number;
    localizationInfoDto: LocalizationInfo;
}

export interface HippotherapyDefaultSection {
    title: string;
    text: string;
}

export interface Quote {
    text: string;
    imgURL: string;
    imgAlternativeText?: string;
}

export interface HippotherapyIntroData {
    imgURL: string;
    imgAlternativeText?: string;
    title: string;
    description: string;
}

export interface HippoventionCenterData {
    /** HTML string (sanitized on render by SafeHtml). */
    title: string;
    imgURL: string;
    imgAlternativeText?: string;
    /** HTML strings, one per list item (sanitized on render by SafeHtml). */
    pros: string[];
    /** HTML string (sanitized on render by SafeHtml). */
    text: string;
}

export interface HippotherapySwipedCard {
    imgURL: string;
    imgAlternativeText: string;
    /** HTML string (sanitized on render by SafeHtml). */
    text: string;
}

export interface HippotherapyAdvantagesSection {
    /** HTML string (sanitized on render by SafeHtml). */
    title: string;
    advantages: HippotherapySwipedCard[];
}

export interface HippotherapyParticipantsSection {
    /** HTML string (sanitized on render by SafeHtml). */
    title: string;
    participants: HippotherapySwipedCard[];
}

export interface HippotherapyEthicsSection {
    /** HTML string (sanitized on render by SafeHtml). */
    title: string;
    imgURL: string;
    imgAlternativeText: string;
    /** HTML string (sanitized on render by SafeHtml). */
    text: string;
    /** Each principle's `text` is an HTML string (sanitized on render by SafeHtml). */
    principles: HippotherapyEthicsPrinciple[];
}

export interface HippotherapyResearchesSection {
    /** HTML string (sanitized on render by SafeHtml). */
    title: string;
    /** HTML string (sanitized on render by SafeHtml). */
    description: string;
    /** `text` is rendered as plain text inside the reference link (it must not contain nested links). */
    researches: { text: string; url?: string }[];
}

export interface HippotherapyAbout {
    introSection: HippotherapyIntroData;
    descriptionSection: HippotherapyDefaultSection;
    quoteSection: Quote;
    hippoventionSection: HippotherapyDefaultSection;
    hippoventionCenterSection: HippoventionCenterData;
    advantagesSection: HippotherapyAdvantagesSection;
    analysisSection: HippotherapyDefaultSection;
    researchSection: HippotherapyResearchesSection;
    anotherQuoteSection: Quote;
    participantsSection: HippotherapyParticipantsSection;
    ethicsSection: HippotherapyEthicsSection;
    localizations?: PublicHippotherapyLocalizationDto[];
}
