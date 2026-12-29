import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { GalleryCard } from './GalleryCard';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { HippotherapyGalleryCardContent } from '@/types/admin/hippotherapy-page';
import {
    itHidesToolbarWhenReadOnly,
    itShowsCharacterCounterBelow,
} from '@/utils/mock-data/admin/section-translation-test-helpers';
import { HippotherapyReadOnlyContext } from '@/pages/admin/hippotherapy-page/context/HippotherapyReadOnlyContext';

jest.mock('@/components/admin/input-groups/rich-text-input-group/RichTextInputGroup');

jest.mock('@/components/admin/image-input/ImageInput');

describe('GalleryCard', () => {
    let onDescriptionChange: jest.Mock;
    let onImageChange: jest.Mock;
    let onImageError: jest.Mock;

    const card: HippotherapyGalleryCardContent = {
        id: 1,
        description: 'Card description',
        image: null,
        imageId: null,
    };

    const renderComponent = (props = {}, isReadOnly = false) =>
        render(
            <HippotherapyReadOnlyContext.Provider value={isReadOnly}>
                <GalleryCard
                    card={card}
                    fieldId="test-card-0"
                    onDescriptionChange={onDescriptionChange}
                    onImageChange={onImageChange}
                    onImageError={onImageError}
                    {...props}
                />
                ,
            </HippotherapyReadOnlyContext.Provider>,
        );

    beforeEach(() => {
        onDescriptionChange = jest.fn();
        onImageChange = jest.fn();
        onImageError = jest.fn();
    });

    it('renders the description and the image input', () => {
        renderComponent();

        expect(screen.getByTestId('mock-rich-input-test-card-0-description')).toHaveValue('Card description');
        expect(screen.getByTestId('mock-image-input')).toBeInTheDocument();
    });

    it('calls onDescriptionChange without validating', () => {
        renderComponent();

        fireEvent.change(screen.getByTestId('mock-rich-input-test-card-0-description'), { target: { value: 'x' } });

        expect(onDescriptionChange).toHaveBeenCalledWith('x');
        expect(screen.queryByText(COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.FIELD_REQUIRED)).not.toBeInTheDocument();
    });

    it('shows a description error on blur when the value is empty', () => {
        renderComponent({ card: { ...card, description: '' } });

        fireEvent.blur(screen.getByTestId('mock-rich-input-test-card-0-description'));

        expect(screen.getByText(COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.FIELD_REQUIRED)).toBeInTheDocument();
    });

    it('does not show a description error when the image input is blurred', () => {
        renderComponent({ card: { ...card, description: '' } });

        fireEvent.blur(screen.getByTestId('mock-image-input-file'));

        expect(screen.queryByText(COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.FIELD_REQUIRED)).not.toBeInTheDocument();
    });

    it('calls onImageChange with the selected file', () => {
        renderComponent();

        const file = new File(['dummy'], 'test.png', { type: 'image/png' });
        fireEvent.change(screen.getByTestId('mock-image-input-file'), { target: { files: [file] } });

        expect(onImageChange).toHaveBeenCalledWith(file);
    });

    it('reports the image error to the parent', () => {
        renderComponent();

        fireEvent.click(screen.getByRole('button', { name: 'Set Error' }));

        expect(onImageError).toHaveBeenCalledWith('image size error');
    });

    it('renders the image error passed from the parent', () => {
        renderComponent({ imageError: 'image size error' });

        expect(screen.getByText('image size error')).toBeInTheDocument();
    });

    it('disables both inputs when disabled is true', () => {
        renderComponent({ disabled: true });

        expect(screen.getByTestId('mock-image-input-file')).toBeDisabled();
        expect(screen.getByTestId('mock-rich-input-test-card-0-description')).toBeDisabled();
    });

    describe('read-only toolbar', () => {
        itHidesToolbarWhenReadOnly(
            (isReadOnly) => renderComponent({}, isReadOnly),
            ['mock-rich-input-test-card-0-description'],
        );
    });

    describe('character counter', () => {
        itShowsCharacterCounterBelow(() => renderComponent(), ['mock-rich-input-test-card-0-description']);
    });
});
