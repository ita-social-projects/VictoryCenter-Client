import React, { useId } from 'react';
import { Button } from '@/components/admin/button/Button';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import styles from '@/components/admin/rich-text-input/RichTextInput.module.scss';

const TEXT = COMMON_TEXT_ADMIN.RICH_TEXT.LINK;

export interface LinkPanelProps {
    panelRef: React.RefObject<HTMLDivElement | null>;
    inputRef: React.RefObject<HTMLInputElement | null>;
    url: string;
    error: string | null;
    isInsideLink: boolean;
    onUrlChange: (url: string) => void;
    onApply: () => void;
    onRemove: () => void;
    onCancel: () => void;
}

export const LinkPanel = ({
    panelRef,
    inputRef,
    url,
    error,
    isInsideLink,
    onUrlChange,
    onApply,
    onRemove,
    onCancel,
}: LinkPanelProps) => {
    const inputId = useId();
    const errorId = useId();

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        // Enter or Escape during IME composition commits or cancels the composed text.
        if (event.nativeEvent.isComposing) return;

        if (event.key === 'Enter') {
            // Stops the implicit submission of a parent form.
            event.preventDefault();
            onApply();
        } else if (event.key === 'Escape') {
            // Keeps a parent Modal (which closes on Escape through a document listener) open.
            event.preventDefault();
            event.stopPropagation();
            event.nativeEvent.stopImmediatePropagation();
            onCancel();
        }
    };

    return (
        // Not aria-modal: the panel does not trap the focus. It closes when the focus leaves the field.
        <div ref={panelRef} className={styles['link-panel']} role="dialog" aria-label={TEXT.PANEL}>
            <label htmlFor={inputId} className={styles['link-panel__label']}>
                {TEXT.URL_LABEL}
            </label>
            {/* type="text": native type="url" validation rejects "example.com", mailto: and tel: inside a form. */}
            <input
                ref={inputRef}
                id={inputId}
                type="text"
                inputMode="url"
                className={styles['link-panel__input']}
                value={url}
                placeholder={TEXT.URL_PLACEHOLDER}
                onChange={(event) => onUrlChange(event.target.value)}
                onKeyDown={handleKeyDown}
                aria-invalid={error !== null}
                aria-describedby={error ? errorId : undefined}
                autoComplete="off"
                spellCheck={false}
            />
            {error && (
                <span id={errorId} className={styles['link-panel__error']} role="alert">
                    {error}
                </span>
            )}
            <div className={styles['link-panel__actions']}>
                <Button buttonStyle="primary" onClick={onApply}>
                    {TEXT.APPLY}
                </Button>
                {isInsideLink && (
                    <Button buttonStyle="secondary" onClick={onRemove}>
                        {TEXT.REMOVE}
                    </Button>
                )}
                <Button buttonStyle="secondary" onClick={onCancel}>
                    {TEXT.CANCEL}
                </Button>
            </div>
        </div>
    );
};
