export const InputGroupMock = ({ id, label, value, onChange, onBlur, disabled, error }: any) => (
    <div>
        <label htmlFor={id}>{label}</label>
        <input id={id} value={value} onChange={onChange} onBlur={onBlur} disabled={disabled} />
        {error && <span role="alert">{error}</span>}
    </div>
);

export const TextAreaGroupMock = ({ id, label, value, onChange, onBlur, disabled, error }: any) => (
    <div>
        <label htmlFor={id}>{label}</label>
        <textarea id={id} value={value} onChange={onChange} onBlur={onBlur} disabled={disabled} />
        {error && <span role="alert">{error}</span>}
    </div>
);

export const ButtonMock = ({ children, onClick, disabled, type = 'button' }: any) => (
    <button type={type} onClick={onClick} disabled={disabled}>
        {children}
    </button>
);

const ModalBase = ({ isOpen, children }: any) => (isOpen ? <div role="dialog">{children}</div> : null);
export const ModalMock = Object.assign(ModalBase, {
    Title: ({ children }: any) => <h2>{children}</h2>,
    Content: ({ children }: any) => <div>{children}</div>,
    Actions: ({ children }: any) => <div>{children}</div>,
});

export const CategoryBarMock = ({
    categories,
    selectedCategory,
    onCategorySelect,
    getCategoryDisplayName,
    getCategoryKey,
}: any) => (
    <div>
        {categories.map((category: any) => (
            <button
                key={getCategoryKey(category)}
                aria-pressed={category === selectedCategory}
                onClick={() => onCategorySelect(category)}
            >
                {getCategoryDisplayName(category)}
            </button>
        ))}
    </div>
);
