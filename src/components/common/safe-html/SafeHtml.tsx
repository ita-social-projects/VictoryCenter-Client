import React, { memo } from 'react';
import classNames from 'classnames';
import { sanitizeWithSafeLinks } from '@/utils/functions/link-url/link-url';
import styles from './SafeHtml.module.scss';

interface SafeHtmlProps extends React.HTMLAttributes<HTMLElement> {
    html: string;
    as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
}

const ALLOWED_TAGS = ['b', 'strong', 'i', 'em', 'br', 'span'];
const ALLOWED_ATTR = ['class'];

export const SafeHtml: React.FC<SafeHtmlProps> = memo(({ html, as: Component = 'div', className, ...props }) => {
    const sanitizedHtml = sanitizeWithSafeLinks(html, ALLOWED_TAGS, ALLOWED_ATTR);

    return (
        <Component
            className={classNames(styles['safe-html'], className)}
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
            {...props}
        />
    );
});

SafeHtml.displayName = 'SafeHtml';
