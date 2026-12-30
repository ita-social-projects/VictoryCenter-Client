import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SingleSelectInput, SingleSelectInputProps } from './SingleSelectInput';

jest.mock('@/assets/icons/chevron-down.svg', () => ({
    ReactComponent: (props: any) => <svg {...props} data-testid="arrow-down-icon" />,
}));

jest.mock('@/assets/icons/chevron-up.svg', () => ({
    ReactComponent: (props: any) => <svg {...props} data-testid="arrow-up-icon" />,
}));

interface Option {
    id: number;
    name: string;
}

const options: Option[] = [
    { id: 1, name: 'Option A' },
    { id: 2, name: 'Option B' },
];

const PLACEHOLDER = 'Select an option';

describe('SingleSelectInput', () => {
    const onChange = jest.fn();
    const onBlur = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
    });

    const getSelect = (props: Partial<SingleSelectInputProps<Option>> = {}) => (
        <>
            <SingleSelectInput<Option>
                options={options}
                getOptionId={(option) => option.id}
                getOptionName={(option) => option.name}
                placeholder={PLACEHOLDER}
                onChange={onChange}
                onBlur={onBlur}
                {...props}
            />
            <input aria-label="outside" />
        </>
    );

    const renderSelect = (props: Partial<SingleSelectInputProps<Option>> = {}) => render(getSelect(props));

    const getTrigger = () => screen.getByRole('button');
    const getOutside = () => screen.getByRole('textbox', { name: 'outside' });
    const getOption = (name: string) => screen.getByRole('option', { name });
    const queryListbox = () => screen.queryByRole('listbox');
    const clickTrigger = async () => await userEvent.click(getTrigger());

    describe('rendering', () => {
        it('renders the placeholder, then the selected value', () => {
            const { rerender } = renderSelect();
            expect(screen.getByText(PLACEHOLDER)).toHaveClass('option-value-placeholder');

            rerender(getSelect({ value: options[0] }));

            expect(screen.getByText('Option A')).toHaveClass('option-value');
        });

        it('toggles the list and arrow icon on trigger clicks', async () => {
            renderSelect();
            expect(screen.getByTestId('arrow-down-icon')).toBeInTheDocument();

            await clickTrigger();
            expect(queryListbox()).toBeInTheDocument();
            expect(screen.getByTestId('arrow-up-icon')).toBeInTheDocument();

            await clickTrigger();
            expect(queryListbox()).not.toBeInTheDocument();
            expect(screen.getByTestId('arrow-down-icon')).toBeInTheDocument();
        });

        it('does not open when disabled', () => {
            renderSelect({ disabled: true });

            fireEvent.click(getTrigger());

            expect(queryListbox()).not.toBeInTheDocument();
        });
    });

    describe('selection', () => {
        it('selects an option by click and keeps focus on the trigger', async () => {
            renderSelect();
            await clickTrigger();

            await userEvent.click(getOption('Option A'));

            expect(onChange).toHaveBeenCalledWith(options[0]);
            expect(queryListbox()).not.toBeInTheDocument();
            expect(getTrigger()).toHaveFocus();
            expect(onBlur).not.toHaveBeenCalled();
        });

        it.each(['Enter', ' '])('selects an option with the "%s" key', async (key) => {
            renderSelect();
            await clickTrigger();

            fireEvent.keyDown(getOption('Option B'), { key });

            expect(onChange).toHaveBeenCalledWith(options[1]);
            expect(queryListbox()).not.toBeInTheDocument();
            expect(onBlur).not.toHaveBeenCalled();
        });

        it('ignores other keys', async () => {
            renderSelect();
            await clickTrigger();

            fireEvent.keyDown(getOption('Option A'), { key: 'a' });

            expect(onChange).not.toHaveBeenCalled();
            expect(queryListbox()).toBeInTheDocument();
        });
    });

    describe('blur', () => {
        it('calls onBlur when the list was closed with the trigger and focus leaves', async () => {
            renderSelect();
            await clickTrigger();
            await clickTrigger();
            expect(onBlur).not.toHaveBeenCalled();

            await userEvent.click(getOutside());

            expect(onBlur).toHaveBeenCalledTimes(1);
        });

        it('closes the list and calls onBlur on an outside click', async () => {
            renderSelect();
            await clickTrigger();

            await userEvent.click(document.body);

            expect(queryListbox()).not.toBeInTheDocument();
            expect(onBlur).toHaveBeenCalledTimes(1);
        });

        it('calls onBlur only after Tab leaves the whole component', async () => {
            renderSelect();
            await clickTrigger();

            await userEvent.tab(); // listbox
            await userEvent.tab(); // Option A
            await userEvent.tab(); // Option B
            expect(onBlur).not.toHaveBeenCalled();

            await userEvent.tab(); // outside
            expect(getOutside()).toHaveFocus();
            expect(queryListbox()).not.toBeInTheDocument();
            expect(onBlur).toHaveBeenCalledTimes(1);
        });
    });
});
