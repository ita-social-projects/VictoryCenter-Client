import { COMMON_TEXT_ADMIN } from '@/const/admin/common';

const getGenericRequiredError = () => `Поле обов'язкове`;

export const EVENTS_TEXT = {
    QUESTION: {
        SAVE_NEW_MATERIAL: 'Зберегти новий матеріал?',
        PUBLISH_NEW_MATERIAL: 'Опублікувати новий матеріал?',
        PUBLISH_MATERIAL: 'Опублікувати матеріал?',
        DELETE_MATERIAL: 'Видалити матеріал?',
        HIDE_SECTION: 'Сховати секцію «Новини і події» для відвідувачів?',
        SHOW_SECTION: 'Показати секцію «Новини і події» для відвідувачів?',
    },
    MESSAGE: {
        DONT_FORGET_TO_ORDER: 'Не забудьте налаштувати порядок відображення матеріалів на сайті',
        FAIL_TO_CREATE_EVENT: 'Виникла помилка під час додавання матеріалу',
        FAIL_TO_UPDATE_EVENT: 'Виникла помилка під час оновлення матеріалу',
        FAIL_TO_DELETE_EVENT: 'Виникла помилка під час видалення матеріалу',
        SECTION_HIDDEN_SUCCESS: 'Секцію «Новини і події» приховано для відвідувачів',
        SECTION_SHOWN_SUCCESS: 'Секцію «Новини і події» показано для відвідувачів',
        FAIL_TO_TOGGLE_SECTION: 'Не вдалося змінити видимість секції «Новини і події»',
    },
    BUTTON: {
        ADD_EVENT: 'Додати новину, подію',
        ADD_MATERIAL: 'Додати матеріал',
    },
    PLACEHOLDER: {
        SEARCH_EVENTS: 'Введіть назву',
    },
    PAGE_CONTENT: {
        SECTION: {
            PAGE_DESCRIPTION: {
                ID: 'events-page-description' as const,
                TITLE: 'Опис сторінки для користувачів',
            },
            EVENTS_BLOCK_TITLE: {
                ID: 'events-block-title' as const,
                TITLE: 'Заголовок блоку подій',
            },
        },
        PLACEHOLDER: {
            PAGE_DESCRIPTION: 'Введіть опис сторінки',
            EVENTS_BLOCK_TITLE: 'Введіть заголовок блоку подій',
        },
        ARIA_LABEL: {
            EDIT_SECTION: 'Редагувати секцію',
            VIEW_SECTION: 'Переглянути секцію',
            HIDE_SECTION: 'Сховати секцію',
            SHOW_SECTION: 'Показати секцію',
        },
        SECTION_TOGGLE: {
            LABEL_HIDDEN: 'Секція прихована для відвідувачів',
            LABEL_VISIBLE: 'Секція видима для відвідувачів',
        },
        CHARACTER_LIMIT: {
            PAGE_DESCRIPTION: 1000,
            EVENTS_BLOCK_TITLE: 100,
        },
    },
    FORM: {
        MODAL_TITLE: 'Додати матеріал',
        EDIT_MODAL_TITLE: 'Редагувати матеріал',
        LINKS_SECTION_TITLE: 'Додати посилання на матеріал',
        LABEL: {
            TITLE: 'Заголовок',
            DESCRIPTION: 'Опис',
            ADDITIONAL_DESCRIPTION: 'Додатковий опис',
            PUBLISH_DATE: 'Дата публікації',
            IMAGE: 'Фото',
            LINK_UKR: 'Посилання для UKR',
            LINK_ENG: 'Посилання для ENG',
        },
        PUBLISH_DATE_PLACEHOLDER: 'ДД/ММ/РРРР',
    },
};

export const EVENTS_PAGE_VALIDATION = {
    PAGE_DESCRIPTION: {
        min: 10,
        max: EVENTS_TEXT.PAGE_CONTENT.CHARACTER_LIMIT.PAGE_DESCRIPTION,
        getRequiredError: () => COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.FIELD_REQUIRED,
        getMinError: () =>
            COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.getMinError(EVENTS_PAGE_VALIDATION.PAGE_DESCRIPTION.min),
        getMaxError: () =>
            COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.getMaxError(EVENTS_PAGE_VALIDATION.PAGE_DESCRIPTION.max),
    },
    EVENTS_BLOCK_TITLE: {
        min: 10,
        max: EVENTS_TEXT.PAGE_CONTENT.CHARACTER_LIMIT.EVENTS_BLOCK_TITLE,
        getRequiredError: () => COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.FIELD_REQUIRED,
        getMinError: () =>
            COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.getMinError(EVENTS_PAGE_VALIDATION.EVENTS_BLOCK_TITLE.min),
        getMaxError: () =>
            COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.getMaxError(EVENTS_PAGE_VALIDATION.EVENTS_BLOCK_TITLE.max),
    },
};
export const EVENT_CATEGORY_VALIDATION = {
    name: {
        min: 2,
        max: 20,
        getMinError: () => `Не менше ${EVENT_CATEGORY_VALIDATION.name.min} символів.`,
        getMaxError: () => `Не більше ${EVENT_CATEGORY_VALIDATION.name.max} символів.`,
        getRequiredError: () => getGenericRequiredError(),
    },
    eventItemsCount: {
        getHasEventNewsCountError: (count: number) => `Категорія використовується, ${count} записи`,
        getRelocationOrRemovalHint: () => 'Видаліть або замініть їх',
    },
};

export const EVENT_CATEGORY_TEXT = {
    FORM: {
        LABEL: {
            NAME: 'Назва',
            CATEGORY: 'Категорія',
        },
        NAME_PLACEHOLDER: 'Введіть назву категорії',
        CATEGORY_PLACEHOLDER: 'Оберіть категорію',
        MESSAGE: {
            FAIL_TO_TRANSLATE: 'Не вдалось перекласти категорію',
        },
    },
    TRANSLATION_MODAL: {
        TITLE: 'Переклад категорії',
        EDIT_TITLE: 'Редагувати категорію',
        LANGUAGE_EN: 'Англійська',
        SAVE_BUTTON: 'Зберегти переклад',
    },
};

export const EVENT_VALIDATION = {
    image: {
        cropWidth: 650,
        cropHeight: 360,
        minWidth: 650,
        minHeight: 360,
        maxSizeMB: 5,
        allowedFormats: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
        getFormatError: () => 'Невірний формат фото, дозволено jpeg, jpg, png, webp',
        getSizeError: (maxSizeMB: number) => `Фото не більше ${maxSizeMB} Mb`,
        getDimensionTooSmallError: () => 'Розмір зображення менший за рекомендований',
        getRequiredError: () => getGenericRequiredError(),
    },
    title: {
        min: 10,
        max: 60,
        getRequiredError: () => getGenericRequiredError(),
        getMinError: () => `Не менше ${EVENT_VALIDATION.title.min} символів`,
        getMaxError: () => `Не більше ${EVENT_VALIDATION.title.max} символів`,
    },
    description: {
        min: 10,
        max: 140,
        getRequiredError: () => getGenericRequiredError(),
        getMinError: () => `Не менше ${EVENT_VALIDATION.description.min} символів`,
        getMaxError: () => `Не більше ${EVENT_VALIDATION.description.max} символів`,
    },
    additionalDescription: {
        min: 2,
        max: 20,
        getMinError: () => `Не менше ${EVENT_VALIDATION.additionalDescription.min} символів`,
        getMaxError: () => `Не більше ${EVENT_VALIDATION.additionalDescription.max} символів`,
    },
    linkUkr: {
        min: 5,
        max: 10000,
        getRequiredError: () => getGenericRequiredError(),
        getMinError: () => `Не менше ${EVENT_VALIDATION.linkUkr.min} символів`,
        getMaxError: () => `Не більше ${EVENT_VALIDATION.linkUkr.max} символів`,
    },
    linkEng: {
        min: 5,
        max: 10000,
        getMinError: () => `Не менше ${EVENT_VALIDATION.linkEng.min} символів`,
        getMaxError: () => `Не більше ${EVENT_VALIDATION.linkEng.max} символів`,
    },
    publishDate: {
        getInvalidError: () => 'Невірний формат дати',
        getRequiredError: () => getGenericRequiredError(),
    },
};

export const EVENT_NOTIFICATION_TIMERS = {
    SYNC_ERROR_MS: 3000,
    SYNC_SUCCESS_MS: 3000,
};

export const DEFAULT_LOAD_ITEMS_COUNT = 5;
export const LIST_ITEM_HEIGHT_IN_PIXELS = 120;

export const EVENT_ITEMS_TEXT = {
    MESSAGE: {
        FAILED_TO_FETCH_ITEMS: 'Виникла помилка, не вдалось завантажити новини та події',
        FAILED_TO_REORDER_ITEMS: 'Виникла помилка, не вдалось змінити порядок елементів',
    },
    ACTIONS: {
        REORDER: 'Змінити порядок елемента',
        EDIT: 'Редагувати матеріал',
        DELETE: 'Видалити матеріал',
        TRANSLATE: 'Перекласти',
    },
    NO_RECORDS: 'Ще немає матеріалу',
};
