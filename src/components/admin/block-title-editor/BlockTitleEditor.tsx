import { useCallback, useState } from 'react';
import { IconButton } from '@/components/admin/icon-button/IconButton';
import { LocalizationStatuses } from '@/components/admin/localization-statuses/LocalizationStatuses';
import { EditBlockTitleModal } from './edit-block-title-modal/EditBlockTitleModal';
import { TranslateBlockTitleModal } from './translate-block-title-modal/TranslateBlockTitleModal';
import { useToast } from '@/contexts/admin/toast-context-provider/ToastContextProvider';
import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { useDataFetch } from '@/hooks/common/use-data-fetch/useDataFetch';
import { BlockTitlesApi } from '@/services/api/admin/block-titles/block-titles-api';
import { BLOCK_TITLE_TEXT } from '@/const/admin/block-titles';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { ACTION_ICONS } from '@/const/common/action-icons';
import { BlockTitleKey } from '@/const/common/block-titles';
import { DEFAULT_LOCALE } from '@/const/common/locales';
import { BlockTitle } from '@/types/admin/block-titles';
import { ToastType } from '@/types/admin/toast';
import { RequestOptions } from '@/types/common/api';
import { LocalizationLanguage } from '@/types/common/language';
import { getBlockTitle } from '@/utils/functions/block-titles/block-titles';
import styles from './BlockTitleEditor.module.scss';

interface BlockTitleEditorProps {
    blockKey: BlockTitleKey;
    selectedLanguage?: LocalizationLanguage;
    translationLanguages: LocalizationLanguage[];
}

export const BlockTitleEditor = ({ blockKey, selectedLanguage, translationLanguages }: BlockTitleEditorProps) => {
    const client = useAdminClient();
    const { addToast } = useToast();
    const [openModal, setOpenModal] = useState<'edit' | 'translate' | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetchBlockTitles = useCallback((options: RequestOptions) => BlockTitlesApi.getAll(client, options), [client]);
    const {
        data: blockTitles,
        isLoading,
        error,
        refetch,
        setData: setBlockTitles,
    } = useDataFetch<BlockTitle[]>({ initialData: [], fetchHandler: fetchBlockTitles });

    const localizations = blockTitles.find(({ key }) => key === blockKey)?.localizations ?? [];

    const save = async (request: () => Promise<BlockTitle>, successMessage: string, errorMessage: string) => {
        setIsSubmitting(true);
        try {
            const saved = await request();
            setBlockTitles((prev) => [...prev.filter(({ key }) => key !== saved.key), saved]);
            setOpenModal(null);
            addToast(successMessage, ToastType.Success);
        } catch {
            addToast(errorMessage, ToastType.Error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleEdit = (title: string) =>
        save(
            () => BlockTitlesApi.update(client, blockKey, { title, localizations: [] }),
            BLOCK_TITLE_TEXT.MESSAGE.SUCCESS_SAVE,
            BLOCK_TITLE_TEXT.MESSAGE.FAIL_TO_SAVE,
        );

    const handleTranslate = (title: string, language: LocalizationLanguage) =>
        save(
            async () => {
                const latestBlockTitles = await BlockTitlesApi.getAll(client);

                return BlockTitlesApi.update(client, blockKey, {
                    title: getBlockTitle(latestBlockTitles, blockKey, DEFAULT_LOCALE),
                    localizations: [{ languageId: language.id, title }],
                });
            },
            COMMON_TEXT_ADMIN.MESSAGE.TRANSLATION_SAVED_SUCCESS,
            BLOCK_TITLE_TEXT.MESSAGE.FAIL_TO_TRANSLATE,
        );

    const handleClose = () => {
        if (!isSubmitting) setOpenModal(null);
    };

    if (error) {
        return (
            <div className={styles.container} role="alert">
                <span className={styles.error}>{BLOCK_TITLE_TEXT.MESSAGE.FAIL_TO_FETCH}</span>
                <button type="button" className={styles.retry} onClick={() => refetch()}>
                    {COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN}
                </button>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <span className={styles.label}>{BLOCK_TITLE_TEXT.CURRENT_TITLE}</span>
            {!isLoading && (
                <>
                    <span className={styles.title}>
                        {getBlockTitle(blockTitles, blockKey, selectedLanguage?.code ?? DEFAULT_LOCALE)}
                    </span>
                    <LocalizationStatuses languages={translationLanguages} localizedEntity={{ localizations }} />
                </>
            )}
            <div className={styles.actions}>
                <IconButton
                    type="button"
                    aria-label={BLOCK_TITLE_TEXT.TRANSLATE}
                    disabled={isLoading || translationLanguages.length === 0}
                    onClick={() => setOpenModal('translate')}
                    DefaultIcon={ACTION_ICONS.translate.default}
                />
                <IconButton
                    type="button"
                    aria-label={BLOCK_TITLE_TEXT.EDIT}
                    disabled={isLoading}
                    onClick={() => setOpenModal('edit')}
                    DefaultIcon={ACTION_ICONS.edit.default}
                    FilledIcon={ACTION_ICONS.edit.hover}
                />
            </div>
            {openModal === 'edit' && (
                <EditBlockTitleModal
                    title={getBlockTitle(blockTitles, blockKey, DEFAULT_LOCALE)}
                    isSubmitting={isSubmitting}
                    onClose={handleClose}
                    onSubmit={handleEdit}
                />
            )}
            {openModal === 'translate' && (
                <TranslateBlockTitleModal
                    blockKey={blockKey}
                    localizations={localizations}
                    translationLanguages={translationLanguages}
                    isSubmitting={isSubmitting}
                    onClose={handleClose}
                    onSubmit={handleTranslate}
                />
            )}
        </div>
    );
};
