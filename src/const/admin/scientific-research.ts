import { MAX_URL_LENGTH } from '@/utils/functions/link-url/link-url';

export const SCIENTIFIC_RESEARCH_TEXT = {
    PLACEHOLDER: { SEARCH: 'Введіть назву' },
    BUTTON: { ADD_PUBLICATION: 'Додати дослідження', REMOVE_PDF: 'Видалити PDF' },
    ACTIONS: { REORDER: 'Змінити порядок', OPEN_PDF: 'Відкрити PDF', OPEN_LINK: 'Відкрити посилання' },
    FORM: {
        TITLE: {
            ADD: 'Додати дослідження',
            EDIT: 'Редагувати дослідження',
            DELETE: 'Видалити дослідження?',
        },
        LABEL: {
            TITLE: 'Назва',
            DESCRIPTION: 'Опис',
            EXTERNAL_URL: 'Посилання на зовнішній ресурс',
            PDF: 'PDF-документ',
        },
        MESSAGE: {
            FAIL_TO_CREATE: 'Не вдалося створити дослідження',
            FAIL_TO_UPDATE: 'Не вдалося оновити дослідження',
            FAIL_TO_DELETE: 'Не вдалося видалити дослідження',
        },
    },
    QUESTION: {
        PUBLISH: 'Опублікувати дослідження?',
        DRAFT: 'Зберегти дослідження як чернетку?',
        DELETE_PUBLISHED: 'Дослідження опубліковане. Ви впевнені, що хочете його видалити?',
    },
    MESSAGE: {
        FAIL_TO_FETCH: 'Не вдалося завантажити наукові дослідження',
        FAIL_TO_REORDER: 'Не вдалося змінити порядок',
        SAVED: 'Дослідження збережено',
        PUBLISHED: 'Дослідження опубліковано',
        DELETED: 'Дослідження видалено',
        VIEW_ERROR: 'Не вдалося відкрити PDF',
        FAIL_TO_TRANSLATE: 'Не вдалося зберегти переклад',
    },
    VALIDATION: {
        TITLE_REQUIRED: "Назва обов'язкова",
        DESCRIPTION_REQUIRED: "Опис обов'язковий",
        RESOURCE_REQUIRED: 'Додайте PDF або посилання на зовнішній ресурс',
        URL_REQUIRED: "Посилання на зовнішній ресурс обов'язкове",
        INVALID_URL: 'Некоректне посилання (потрібно http:// або https://)',
    },
};

export const SCIENTIFIC_RESEARCH_VALIDATION = {
    title: { max: 200 },
    description: { max: 2000 },
    externalUrl: { max: MAX_URL_LENGTH },
};
