import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ReactComponent as ArrowDown } from '@/assets/icons/chevron-down.svg';
import { ReactComponent as ArrowUp } from '@/assets/icons/chevron-up.svg';
import classNames from 'classnames';
import './SingleSelectInput.scss';

export interface SingleSelectInputProps<T extends Record<string, any>> {
    options: T[];
    value?: T;
    onChange?: (value: T) => void;
    onBlur?: () => void;
    getOptionId: (value: T) => string | number;
    getOptionName: (value: T) => string;
    placeholder: string;
    disabled?: boolean;
    id?: string;
}

export const SingleSelectInput = <T extends Record<string, any>>({
    options,
    value,
    onChange,
    onBlur,
    getOptionId,
    getOptionName,
    placeholder,
    disabled = false,
    id,
}: SingleSelectInputProps<T>) => {
    const [isOpen, setIsOpen] = useState(false);
    const buttonRef = useRef<HTMLButtonElement>(null);

    const toggleDropdown = useCallback(() => {
        if (!disabled) {
            buttonRef.current?.focus();
            setIsOpen((prev) => !prev);
        }
    }, [disabled]);

    const handleSelectOption = (option: T) => {
        onChange?.(option);
        buttonRef.current?.focus();
        setIsOpen(false);
    };

    const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;

        setIsOpen(false);
        onBlur?.();
    };

    const displayLabel = useMemo(() => {
        return value ? getOptionName(value) : placeholder;
    }, [value, getOptionName, placeholder]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, option: T) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelectOption(option);
        }
    };

    return (
        <div
            className={classNames('singleselect', {
                'singleselect-selected': isOpen,
            })}
            onBlur={handleBlur}
        >
            <button
                ref={buttonRef}
                type="button"
                className={classNames('select-input', { 'select-input-disabled': disabled })}
                onMouseDown={(e) => e.preventDefault()}
                onClick={toggleDropdown}
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                id={id}
            >
                <div
                    className={classNames(
                        { 'option-value': displayLabel !== placeholder },
                        { 'option-value-placeholder': displayLabel === placeholder },
                    )}
                >
                    {displayLabel}
                </div>
                <div className="placeholder-arrow">
                    {isOpen ? <ArrowUp className="icon-img" /> : <ArrowDown className="icon-img" />}
                </div>
            </button>

            {isOpen && !disabled && (
                <div
                    className="singleselect-options"
                    role="listbox"
                    aria-activedescendant={value ? `option-${String(getOptionId(value))}` : undefined}
                    tabIndex={0}
                >
                    {options.map((option) => {
                        const id = getOptionId(option);
                        const name = getOptionName(option);
                        const isSelected = value && getOptionId(value) === id;
                        return (
                            <div
                                key={id}
                                id={`option-${String(id)}`}
                                className={classNames('option', { 'option-selected': isSelected })}
                                onClick={() => handleSelectOption(option)}
                                onKeyDown={(e) => handleKeyDown(e, option)}
                                role="option"
                                aria-selected={isSelected}
                                tabIndex={0}
                            >
                                {name}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
