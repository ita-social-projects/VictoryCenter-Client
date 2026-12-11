import { useMemo } from 'react';
import { VisibilityStatusLabel } from '@/components/admin/visibility-status-label/VisibilityStatusLabel';
import { LocalizationStatuses } from '@/components/admin/localization-statuses/LocalizationStatuses';
import { IconButton } from '@/components/admin/icon-button/IconButton';
import { ACTION_ICONS } from '@/const/common/action-icons';
import { SCIENTIFIC_RESEARCH_TEXT } from '@/const/admin/scientific-research';
import { getLinkAttributes } from '@/utils/functions/link-url/link-url'; // adjust path
import { returnDisplayedLocalization } from '@/utils/functions/localization/localization';
import { LocalizationLanguage } from '@/types/common/language';
import { ScientificPublication } from '@/types/admin/scientific-research';
import '@/pages/admin/faq/components/faq-component/FaqComponent.scss';
import './ScientificResearchListItem.module.scss';

export interface ScientificResearchListItemProps {
    publication: ScientificPublication;
    language: LocalizationLanguage;
    translationLanguages: LocalizationLanguage[];
    handleOnDelete: (item: ScientificPublication) => void;
    handleOnEdit: (item: ScientificPublication) => void;
    handleOnTranslate: (item: ScientificPublication) => void;
    handleOnViewPdf: (item: ScientificPublication) => void;
}

export const ScientificResearchListItem = ({
    publication,
    language,
    translationLanguages,
    handleOnDelete,
    handleOnEdit,
    handleOnTranslate,
    handleOnViewPdf,
}: ScientificResearchListItemProps) => {
    const { title, description } = useMemo(() => {
        const loc = returnDisplayedLocalization(publication, language.code);
        return { title: loc?.title || publication.title, description: loc?.description || publication.description };
    }, [publication, language]);

    return (
        <div className="admin-page_faq-item">
            <div className="faq-info">
                <div className="faq-info-question">
                    <p>{title}</p>
                    <LocalizationStatuses languages={translationLanguages} localizedEntity={publication} />
                </div>
                <div className="faq-info-answer">
                    <p>{description}</p>
                    <div className="scientific-research-resources">
                        {publication.pdf && (
                            <button
                                type="button"
                                className="scientific-research-resource"
                                onClick={() => handleOnViewPdf(publication)}
                            >
                                {SCIENTIFIC_RESEARCH_TEXT.ACTIONS.OPEN_PDF}: {publication.pdf.fileName}
                            </button>
                        )}
                        {publication.externalUrl && (
                            <a
                                className="scientific-research-resource"
                                href={publication.externalUrl}
                                {...getLinkAttributes(publication.externalUrl)}
                            >
                                {SCIENTIFIC_RESEARCH_TEXT.ACTIONS.OPEN_LINK}
                            </a>
                        )}
                    </div>
                </div>
                <div className="faq-info-status">
                    <VisibilityStatusLabel status={publication.status} />
                </div>
            </div>
            <div className="faq-actions">
                <div className="faq-actions-buttons">
                    <IconButton
                        type="button"
                        onClick={() => handleOnTranslate(publication)}
                        className="faq-translate-btn"
                        DefaultIcon={ACTION_ICONS.translate.default}
                    />
                    <IconButton
                        type="button"
                        onClick={() => handleOnEdit(publication)}
                        className="faq-edit-btn"
                        FilledIcon={ACTION_ICONS.edit.hover}
                        DefaultIcon={ACTION_ICONS.edit.default}
                    />
                    <IconButton
                        type="button"
                        onClick={() => handleOnDelete(publication)}
                        className="faq-delete-btn"
                        FilledIcon={ACTION_ICONS.delete.hover}
                        DefaultIcon={ACTION_ICONS.delete.default}
                    />
                </div>
            </div>
        </div>
    );
};
