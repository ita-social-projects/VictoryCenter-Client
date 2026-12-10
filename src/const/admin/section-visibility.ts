import { PublicSection } from '@/types/common/section-visibility';

const SECTION_NAMES: Record<PublicSection, string> = {
    EventsAndNews: 'Новини і події',
    History: 'Історія',
};

export const SECTION_VISIBILITY_TEXT = {
    LABEL: {
        VISIBLE: 'Секція видима для відвідувачів',
        HIDDEN: 'Секція прихована для відвідувачів',
    },
    QUESTION: {
        HIDE: (section: PublicSection) => `Сховати секцію «${SECTION_NAMES[section]}» для відвідувачів?`,
        SHOW: (section: PublicSection) => `Показати секцію «${SECTION_NAMES[section]}» для відвідувачів?`,
    },
    MESSAGE: {
        HIDDEN_SUCCESS: (section: PublicSection) => `Секцію «${SECTION_NAMES[section]}» приховано для відвідувачів`,
        SHOWN_SUCCESS: (section: PublicSection) => `Секцію «${SECTION_NAMES[section]}» показано для відвідувачів`,
        FAIL_TO_UPDATE: (section: PublicSection) => `Не вдалося змінити видимість секції «${SECTION_NAMES[section]}»`,
        FAIL_TO_FETCH: 'Не вдалося завантажити видимість секції',
    },
} as const;
