import { memo } from 'react';
import { EthicsPrinciple } from './ethics-principle/EthicsPrinciple';
import { ImageInput } from '@/components/admin/image-input/ImageInput';
import { RichTextInputGroup } from '@/components/admin/input-groups/rich-text-input-group/RichTextInputGroup';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import {
    HIPPOTHERAPY_PAGE_CHAR_LIMITS,
    HIPPOTHERAPY_PAGE_DEFAULT_IMAGE_STYLES,
    HIPPOTHERAPY_PAGE_IMAGE_CONFIGS,
} from '@/const/admin/hippotherapy-page';
import { HippotherapyEthicsSectionContent } from '@/types/admin/hippotherapy-page';
import { SectionTranslationHeader } from '../../section-translation-header/SectionTranslationHeader';
import './EthicsSection.scss';
import { EntityLocalization, LocalizationLanguage } from '@/types/common/language';
import { useSectionFields } from '@/hooks/admin/use-section-hippotherapy-fields/use-section-hippotherapy-fields';

export interface EthicsSectionProps {
    value: HippotherapyEthicsSectionContent;
    onChange: (value: HippotherapyEthicsSectionContent) => void;
    onImageError?: (error: string | null) => void;
    disabled?: boolean;
    onTranslateClick?: () => void;
    isTranslateDisabled?: boolean;
    translationLanguages?: LocalizationLanguage[];
    localizations?: EntityLocalization[];
    languageCode?: string;
}

const EthicsSectionComponent = ({
    value,
    onChange,
    onImageError,
    disabled,
    onTranslateClick,
    isTranslateDisabled,
    translationLanguages,
    localizations,
    languageCode,
}: EthicsSectionProps) => {
    const { imageError, handleImageErrorChange, handleImageChange, isReadOnly, title, description } = useSectionFields({
        value,
        onChange,
        onImageError,
        languageCode,
    });

    const handlePrincipleChange = (index: number, text: string) => {
        const principles = value.principles.map((item, itemIndex) => (itemIndex === index ? { ...item, text } : item));
        onChange({ ...value, principles });
    };

    return (
        <div className="hippotherapy-ethics-section">
            <SectionTranslationHeader
                onTranslateClick={onTranslateClick}
                isTranslateDisabled={isTranslateDisabled}
                languages={translationLanguages}
                localizations={localizations}
            />

            <div className="hippotherapy-ethics-section-image-container">
                <div className="hippotherapy-ethics-section-image">
                    <ImageInput
                        variant="whoWeAre"
                        value={value.image}
                        onChange={handleImageChange}
                        setError={handleImageErrorChange}
                        label={COMMON_TEXT_ADMIN.INPUT.ADD_FILE_HERE}
                        subText={COMMON_TEXT_ADMIN.INPUT.getImageSizeSubText(
                            HIPPOTHERAPY_PAGE_IMAGE_CONFIGS.ETHICS.cropHeight,
                            HIPPOTHERAPY_PAGE_IMAGE_CONFIGS.ETHICS.cropWidth,
                        )}
                        cropWidth={HIPPOTHERAPY_PAGE_IMAGE_CONFIGS.ETHICS.cropWidth}
                        cropHeight={HIPPOTHERAPY_PAGE_IMAGE_CONFIGS.ETHICS.cropHeight}
                        minWidth={HIPPOTHERAPY_PAGE_IMAGE_CONFIGS.ETHICS.minWidth}
                        minHeight={HIPPOTHERAPY_PAGE_IMAGE_CONFIGS.ETHICS.minHeight}
                        style={HIPPOTHERAPY_PAGE_DEFAULT_IMAGE_STYLES.ETHICS}
                        disabled={disabled}
                    />
                    <div className="hippotherapy-ethics-section-overlay">
                        <div className="hippotherapy-ethics-section-summary">
                            <RichTextInputGroup
                                label={COMMON_TEXT_ADMIN.TYPE.TITLE}
                                isRequired
                                id="hippotherapy-ethics-title"
                                name="hippotherapy-ethics-title"
                                value={value.title}
                                onChange={title.handleChange}
                                onBlur={title.handleBlur}
                                maxLength={HIPPOTHERAPY_PAGE_CHAR_LIMITS.ETHICS_TITLE}
                                showCounterBelow
                                error={title.error}
                                disabled={disabled}
                                hideToolbar={isReadOnly}
                            />
                            <RichTextInputGroup
                                label={COMMON_TEXT_ADMIN.TYPE.DESCRIPTION}
                                isRequired
                                id="hippotherapy-ethics-description"
                                name="hippotherapy-ethics-description"
                                value={value.description}
                                onChange={description.handleChange}
                                onBlur={description.handleBlur}
                                maxLength={HIPPOTHERAPY_PAGE_CHAR_LIMITS.ETHICS_DESCRIPTION}
                                showCounterBelow
                                error={description.error}
                                disabled={disabled}
                                hideToolbar={isReadOnly}
                            />
                        </div>
                        <div className="hippotherapy-ethics-section-principles">
                            {value.principles.map((principle, index) => (
                                <EthicsPrinciple
                                    key={index}
                                    value={principle.text}
                                    fieldId={`hippotherapy-ethics-principle-${index}`}
                                    onChange={(nextValue) => handlePrincipleChange(index, nextValue)}
                                    disabled={disabled}
                                    languageCode={languageCode}
                                />
                            ))}
                        </div>
                    </div>
                </div>
                {imageError && <p className="hippotherapy-ethics-section-error">{imageError}</p>}
            </div>
        </div>
    );
};

export const EthicsSection = memo(EthicsSectionComponent);
