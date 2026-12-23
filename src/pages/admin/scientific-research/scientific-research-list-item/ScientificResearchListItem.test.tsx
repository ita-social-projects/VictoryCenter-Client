import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { SCIENTIFIC_RESEARCH_TEXT } from '@/const/admin/scientific-research';
import { VisibilityStatus } from '@/types/admin/common';
import { returnDisplayedLocalization } from '@/utils/functions/localization/localization';
import { createPublication, EN_LANGUAGE, UK_LANGUAGE } from '@/utils/mock-data/admin/scientific-research';
import { ScientificResearchListItem, ScientificResearchListItemProps } from './ScientificResearchListItem';

jest.mock('@/utils/functions/localization/localization', () => ({ returnDisplayedLocalization: jest.fn() }));
jest.mock('@/utils/functions/link-url/link-url', () => ({
    getLinkAttributes: () => ({ target: '_blank', rel: 'noopener noreferrer' }),
}));
jest.mock('@/components/admin/localization-statuses/LocalizationStatuses', () => ({
    LocalizationStatuses: () => <div data-testid="localization-statuses" />,
}));
jest.mock('@/components/admin/visibility-status-label/VisibilityStatusLabel', () => {
    const { VisibilityStatus } = require('@/types/admin/common');
    return {
        VisibilityStatusLabel: ({ status }: { status: number }) => (
            <div data-testid="status">{VisibilityStatus[status]}</div>
        ),
    };
});

describe('ScientificResearchListItem', () => {
    const handlers = {
        handleOnDelete: jest.fn(),
        handleOnEdit: jest.fn(),
        handleOnTranslate: jest.fn(),
        handleOnViewPdf: jest.fn(),
    };
    const publication = createPublication();

    const renderItem = (overrides: Partial<ScientificResearchListItemProps> = {}) =>
        render(
            <ScientificResearchListItem
                publication={publication}
                language={UK_LANGUAGE}
                translationLanguages={[UK_LANGUAGE, EN_LANGUAGE]}
                {...handlers}
                {...overrides}
            />,
        );

    const getPdfButton = () =>
        screen.queryByRole('button', { name: new RegExp(SCIENTIFIC_RESEARCH_TEXT.ACTIONS.OPEN_PDF) });
    const getLink = () => screen.queryByRole('link', { name: SCIENTIFIC_RESEARCH_TEXT.ACTIONS.OPEN_LINK });
    const getTranslateButton = () => document.querySelector('.faq-translate-btn') as HTMLElement;
    const getEditButton = () => document.querySelector('.faq-edit-btn') as HTMLElement;
    const getDeleteButton = () => document.querySelector('.faq-delete-btn') as HTMLElement;

    beforeEach(() => {
        jest.clearAllMocks();
        (returnDisplayedLocalization as jest.Mock).mockReturnValue(undefined);
    });

    it('renders title, description, status and localization statuses', () => {
        renderItem();

        expect(screen.getByText('Title')).toBeInTheDocument();
        expect(screen.getByText('Description')).toBeInTheDocument();
        expect(screen.getByTestId('status')).toHaveTextContent(VisibilityStatus[VisibilityStatus.Published]);
        expect(screen.getByTestId('localization-statuses')).toBeInTheDocument();
    });

    it('shows the localized title and description for the selected language', () => {
        (returnDisplayedLocalization as jest.Mock).mockReturnValue({
            title: 'English title',
            description: 'English description',
        });
        renderItem({ language: EN_LANGUAGE });

        expect(returnDisplayedLocalization).toHaveBeenCalledWith(publication, 'en');
        expect(screen.getByText('English title')).toBeInTheDocument();
        expect(screen.getByText('English description')).toBeInTheDocument();
        expect(screen.queryByText('Title')).not.toBeInTheDocument();
    });

    it('falls back to the default text when the localization has empty fields', () => {
        (returnDisplayedLocalization as jest.Mock).mockReturnValue({ title: '', description: '' });
        renderItem();

        expect(screen.getByText('Title')).toBeInTheDocument();
        expect(screen.getByText('Description')).toBeInTheDocument();
    });

    describe('resources', () => {
        it('shows the pdf button with the file name and opens the pdf on click', () => {
            renderItem();

            expect(getPdfButton()).toHaveTextContent('paper.pdf');
            fireEvent.click(getPdfButton()!);
            expect(handlers.handleOnViewPdf).toHaveBeenCalledWith(publication);
        });

        it('renders the external link with the shared target and rel attributes', () => {
            renderItem();

            expect(getLink()).toHaveAttribute('href', 'https://example.com');
            expect(getLink()).toHaveAttribute('target', '_blank');
            expect(getLink()).toHaveAttribute('rel', 'noopener noreferrer');
        });

        it('hides resources that the publication does not have', () => {
            renderItem({ publication: createPublication({ pdf: null, externalUrl: null }) });

            expect(getPdfButton()).not.toBeInTheDocument();
            expect(getLink()).not.toBeInTheDocument();
        });
    });

    it.each([
        ['translate', getTranslateButton, 'handleOnTranslate'],
        ['edit', getEditButton, 'handleOnEdit'],
        ['delete', getDeleteButton, 'handleOnDelete'],
    ] as const)('calls the %s handler with the publication', (_name, getButton, handler) => {
        renderItem();

        expect(getButton()).not.toBeNull();
        fireEvent.click(getButton());

        expect(handlers[handler]).toHaveBeenCalledTimes(1);
        expect(handlers[handler]).toHaveBeenCalledWith(publication);
    });
});
