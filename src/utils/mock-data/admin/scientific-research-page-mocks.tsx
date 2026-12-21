// Stand-ins for everything ScientificResearchPageContent renders. Use inside jest.mock factories:
//   jest.mock('<path>', () => ({ AdminPanelToolbar: require('@/utils/mock-data/admin/scientific-research-page-mocks').ToolbarMock }));
import React, { useState } from 'react';
import { VisibilityStatus } from '@/types/admin/common';

export const ToolbarMock = (p: any) => {
    const [searchResult, setSearchResult] = useState<unknown>(null);

    return (
        <div data-testid="toolbar">
            <button onClick={p.onAddItem}>add</button>
            <button onClick={() => p.onStatusFilterChange(VisibilityStatus.Draft)}>filter-draft</button>
            <button onClick={() => p.onStatusFilterChange(undefined)}>filter-all</button>
            <button onClick={async () => setSearchResult(await p.fetchSearchItems('alp', { offset: 0, limit: 5 }))}>
                search
            </button>
            <output data-testid="search-result">{searchResult ? JSON.stringify(searchResult) : ''}</output>
            <button onClick={() => p.onSuggestionSelect(2, { id: 2, title: 'x' })}>select-suggestion</button>
            <button onClick={p.onSearchClear}>clear-search</button>
        </div>
    );
};

export const InfiniteScrollListMock = ({ items, renderItem, isLoading, emptyStateMessage }: any) => (
    <div data-testid="list">
        {isLoading && <span>loading</span>}
        {items.map((item: any) => renderItem(item))}
        {!isLoading && items.length === 0 && <p>{emptyStateMessage}</p>}
    </div>
);

export const DraggableListItemMock = ({
    entity,
    renderEntityComponent,
    entities,
    onEntitiesReordered,
    hideDragHandle,
}: any) => (
    <div data-testid={`draggable-${entity.id}`} data-handle-hidden={String(!!hideDragHandle)}>
        {renderEntityComponent(entity)}
        <button onClick={() => onEntitiesReordered([...entities].reverse())}>reorder-{entity.id}</button>
    </div>
);

export const ListItemMock = (p: any) => (
    <div>
        <span>{p.publication.title}</span>
        <button onClick={() => p.handleOnViewPdf(p.publication)}>pdf-{p.publication.id}</button>
        <button onClick={() => p.handleOnEdit(p.publication)}>edit-{p.publication.id}</button>
    </div>
);

export const PageModalsMock = (p: any) => (
    <div data-testid="modals" data-add-open={String(p.modalsStateControl.modalState.isAddModalOpen)}>
        <button onClick={() => p.onAdd({ id: 99, status: VisibilityStatus.Published })}>saved-published</button>
        <button onClick={() => p.onEdit({ id: 99, status: VisibilityStatus.Draft })}>saved-draft</button>
        <button onClick={() => p.onDelete({ id: 1 })}>deleted</button>
        <button onClick={() => p.onTranslate({ id: 1 })}>translated</button>
    </div>
);
