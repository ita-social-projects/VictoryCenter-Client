import { useCallback, useRef, useState } from 'react';
import classNames from 'classnames';
import { Button } from '@/components/admin/button/Button';
import { ConfirmationModal } from '@/components/admin/confirmation-modal/ConfirmationModal';
import { ReactComponent as EyeOpenedIcon } from '@/assets/icons/eye-opened.svg';
import { ReactComponent as EyeClosedIcon } from '@/assets/icons/eye-closed.svg';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { SECTION_VISIBILITY_TEXT } from '@/const/admin/section-visibility';
import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { useOnMountUnsafe } from '@/hooks/common/use-on-mount-unsafe/useOnMountUnsafe';
import { useToast } from '@/contexts/admin/toast-context-provider/ToastContextProvider';
import { SectionVisibilityAdminApi } from '@/services/api/admin/section-visibility/section-visibility-api';
import { SectionVisibilityApi } from '@/services/api/public/section-visibility/section-visibility-api';
import { ToastType } from '@/types/admin/toast';
import { PublicSection } from '@/types/common/section-visibility';
import styles from './SectionVisibilityToggle.module.scss';

export interface SectionVisibilityToggleProps {
    section: PublicSection;
    className?: string;
}

export const SectionVisibilityToggle = ({ section, className }: SectionVisibilityToggleProps) => {
    const client = useAdminClient();
    const { addToast } = useToast();
    const [isHidden, setIsHidden] = useState<boolean | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const isUpdatingRef = useRef(false);

    useOnMountUnsafe(() => {
        const fetchVisibility = async () => {
            try {
                const visibilities = await SectionVisibilityApi.getAll();
                setIsHidden(visibilities.find((item) => item.section === section)?.isHidden ?? false);
            } catch {
                addToast(SECTION_VISIBILITY_TEXT.MESSAGE.FAIL_TO_FETCH, ToastType.Error);
            }
        };

        void fetchVisibility();
    });

    const openConfirm = useCallback(() => {
        if (isUpdatingRef.current) return;
        setIsConfirmOpen(true);
    }, []);

    const closeConfirm = useCallback(() => {
        if (!isUpdatingRef.current) {
            setIsConfirmOpen(false);
        }
    }, []);

    const handleConfirm = useCallback(async () => {
        if (isUpdatingRef.current || isHidden === null) return;

        isUpdatingRef.current = true;
        setIsUpdating(true);
        setIsConfirmOpen(false);

        try {
            const updated = await SectionVisibilityAdminApi.update(client, section, !isHidden);
            setIsHidden(updated.isHidden);
            addToast(
                updated.isHidden
                    ? SECTION_VISIBILITY_TEXT.MESSAGE.HIDDEN_SUCCESS(section)
                    : SECTION_VISIBILITY_TEXT.MESSAGE.SHOWN_SUCCESS(section),
                ToastType.Success,
            );
        } catch {
            addToast(SECTION_VISIBILITY_TEXT.MESSAGE.FAIL_TO_UPDATE(section), ToastType.Error);
        } finally {
            isUpdatingRef.current = false;
            setIsUpdating(false);
        }
    }, [client, section, isHidden, addToast]);

    const isSectionHidden = isHidden ?? false;

    return (
        <div className={classNames(styles['section-visibility-toggle'], className)}>
            <Button
                buttonStyle="secondary"
                className={classNames(styles['section-visibility-toggle-button'], {
                    [styles['section-visibility-toggle-button--hidden']]: isSectionHidden,
                })}
                onClick={openConfirm}
                disabled={isHidden === null || isUpdating}
            >
                {isSectionHidden ? <EyeClosedIcon /> : <EyeOpenedIcon />}
                <span>
                    {isSectionHidden ? SECTION_VISIBILITY_TEXT.LABEL.HIDDEN : SECTION_VISIBILITY_TEXT.LABEL.VISIBLE}
                </span>
            </Button>
            <ConfirmationModal
                isOpen={isConfirmOpen}
                onClose={closeConfirm}
                title={
                    isSectionHidden
                        ? SECTION_VISIBILITY_TEXT.QUESTION.SHOW(section)
                        : SECTION_VISIBILITY_TEXT.QUESTION.HIDE(section)
                }
                confirmText={COMMON_TEXT_ADMIN.BUTTON.YES}
                cancelText={COMMON_TEXT_ADMIN.BUTTON.NO}
                onConfirm={handleConfirm}
                onCancel={closeConfirm}
                isButtonsDisabled={isUpdating}
            />
        </div>
    );
};
