import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ReportsMetricsBlock, ReportsMetricsBlockProps } from './ReportsMetricsBlock';

jest.mock('@/components/admin/input-groups/input-with-character-limit-group/InputWithCharacterLimitGroup', () => ({
    InputWithCharacterLimitGroup: ({ label, id, value, onChange, onBlur, error, showCounter }: any) => (
        <div>
            <label htmlFor={id}>{label}</label>
            <input
                id={id}
                data-testid={`mock-input-${id}`}
                data-show-counter={String(showCounter)}
                value={value}
                onChange={onChange}
                onBlur={onBlur}
            />
            {error && <span data-testid={`mock-error-${id}`}>{error}</span>}
        </div>
    ),
}));

jest.mock('./ReportsMetricsBlock.module.scss', () => ({}));

type FieldId = 'before' | 'after';

const setupBlock = (overrides: Partial<ReportsMetricsBlockProps<FieldId>> = {}) => {
    const props: ReportsMetricsBlockProps<FieldId> = {
        windowTitle: 'Вікно 3: Рівень дистресу',
        description: 'Шкала 0–10',
        fields: [
            { id: 'before', label: 'До участі', value: '6,8' },
            { id: 'after', label: 'Після участі', value: '', error: 'Помилка' },
        ],
        onChange: jest.fn(),
        onBlur: jest.fn(),
        ...overrides,
    };
    render(<ReportsMetricsBlock {...props} />);
    return props;
};

describe('ReportsMetricsBlock', () => {
    it('renders the title, the description and a labelled input per field', () => {
        setupBlock();

        expect(screen.getByText('Вікно 3: Рівень дистресу')).toBeInTheDocument();
        expect(screen.getByText('Шкала 0–10')).toBeInTheDocument();
        expect(screen.getByLabelText('До участі')).toHaveValue('6,8');
        expect(screen.getByLabelText('Після участі')).toHaveValue('');
        expect(screen.getByLabelText('До участі')).toHaveAttribute('id', 'program-outcome-before');
    });

    it('shows the error of a field', () => {
        setupBlock();

        expect(screen.getByTestId('mock-error-program-outcome-after')).toHaveTextContent('Помилка');
        expect(screen.queryByTestId('mock-error-Вікно 3: Рівень дистресу-before')).not.toBeInTheDocument();
    });

    it('hides the character counter', () => {
        setupBlock();

        expect(screen.getByLabelText('До участі')).toHaveAttribute('data-show-counter', 'false');
    });

    it('passes the typed text to onChange unchanged, with the field id', () => {
        const props = setupBlock();

        fireEvent.change(screen.getByLabelText('До участі'), { target: { value: '-6,85' } });

        expect(props.onChange).toHaveBeenCalledWith('before', '-6,85');
    });

    it('passes the field value to onBlur with the field id', () => {
        const props = setupBlock();

        fireEvent.blur(screen.getByLabelText('До участі'));

        expect(props.onBlur).toHaveBeenCalledWith('before', '6,8');
    });
});
