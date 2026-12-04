import {
    enforceSafeAnchors,
    getLinkAttributes,
    isSafeLinkUrl,
    LINK_ALLOWED_ATTR,
    LINK_REL,
    LINK_TARGET,
    normalizeLinkUrl,
    SAFE_LINK_PROTOCOLS,
    SAFE_LINK_URI_REGEXP,
    sanitizeWithSafeLinks,
} from './link-url';

const createContainer = (html: string) => {
    const container = document.createElement('div');
    container.innerHTML = html;
    return container;
};

describe('link constants', () => {
    it('exposes the link defaults', () => {
        expect(LINK_TARGET).toBe('_blank');
        expect(LINK_REL).toBe('noopener noreferrer');
        expect(SAFE_LINK_PROTOCOLS).toEqual(['http:', 'https:', 'mailto:', 'tel:']);
        expect(LINK_ALLOWED_ATTR).toEqual(['href', 'target', 'rel']);
    });

    it.each(['https://a.com', 'HTTP://a.com', 'mailto:a@b.com', 'tel:+380'])('URI regexp accepts %s', (url) => {
        expect(SAFE_LINK_URI_REGEXP.test(url)).toBe(true);
    });

    // eslint-disable-next-line no-script-url -- verifies script URLs are rejected
    it.each(['javascript:alert(1)', 'data:text/html,x', '/relative', 'ftp://a.com'])('URI regexp rejects %s', (url) => {
        expect(SAFE_LINK_URI_REGEXP.test(url)).toBe(false);
    });
});

describe('normalizeLinkUrl', () => {
    it.each(['', '   '])('returns an empty string for blank input %p', (raw) => {
        expect(normalizeLinkUrl(raw)).toBe('');
    });

    it('trims the input', () => {
        expect(normalizeLinkUrl('  https://example.com  ')).toBe('https://example.com');
    });

    it.each([
        'https://example.com/path?q=1',
        'http://example.com',
        'mailto:info@example.com',
        'tel:+380671234567',
        // eslint-disable-next-line no-script-url -- unsafe schemes are kept so validation rejects them
        'javascript:alert(1)',
    ])('returns input that already has a scheme as-is: %s', (raw) => {
        expect(normalizeLinkUrl(raw)).toBe(raw);
    });

    it.each(['/programs', './page', '#anchor', '?query=1', '//evil.com'])(
        'returns relative input unchanged so validation rejects it: %s',
        (raw) => {
            expect(normalizeLinkUrl(raw)).toBe(raw);
        },
    );

    it('turns a bare email into a mailto link', () => {
        expect(normalizeLinkUrl('a@b.com')).toBe('mailto:a@b.com');
    });

    it.each([
        ['+380 (67) 123-45-67', 'tel:+380671234567'],
        ['067 123 45 67', 'tel:0671234567'],
        ['12345', 'tel:12345'],
    ])('turns the phone number %s into a tel link', (raw, expected) => {
        expect(normalizeLinkUrl(raw)).toBe(expected);
    });

    it.each([
        ['example.com', 'https://example.com'],
        ['www.example.com/path', 'https://www.example.com/path'],
        ['example.com:8080/path', 'https://example.com:8080/path'],
        ['1234', 'https://1234'],
    ])('prepends https:// to %s', (raw, expected) => {
        expect(normalizeLinkUrl(raw)).toBe(expected);
    });
});

describe('getLinkAttributes', () => {
    it('returns target and rel for https: URLs', () => {
        expect(getLinkAttributes('https://example.com')).toEqual({ target: LINK_TARGET, rel: LINK_REL });
    });

    it('returns target and rel for http: URLs', () => {
        expect(getLinkAttributes('http://example.com')).toEqual({ target: LINK_TARGET, rel: LINK_REL });
    });

    it('returns an empty object for mailto: URLs', () => {
        expect(getLinkAttributes('mailto:a@b.com')).toEqual({});
    });

    it('returns an empty object for tel: URLs', () => {
        expect(getLinkAttributes('tel:+1234567890')).toEqual({});
    });

    it('returns an empty object for unsafe URLs (fallback)', () => {
        // eslint-disable-next-line no-script-url
        expect(getLinkAttributes('javascript:alert(1)')).toEqual({});
    });
});

describe('isSafeLinkUrl', () => {
    it.each([
        'https://example.com',
        'http://example.com/path?q=1#hash',
        'HTTPS://Example.com',
        'mailto:info@example.com',
        'tel:+380671234567',
        'https://xn--80aikifvh.xn--j1amh',
        'tel:12345',
    ])('accepts %s', (url) => {
        expect(isSafeLinkUrl(url)).toBe(true);
    });

    /* eslint-disable no-script-url -- verifies script URLs are rejected */
    it.each([
        ['javascript:', 'javascript:alert(1)'],
        ['mixed-case javascript:', 'JaVaScRiPt:alert(1)'],
        ['javascript: with leading whitespace', ' javascript:alert(1)'],
        ['javascript: with a leading control character', '\u0001javascript:alert(1)'],
        ['javascript: with an embedded tab', 'java\tscript:alert(1)'],
        ['javascript: with an embedded DEL character', 'java\u007Fscript:alert(1)'],
        ['data:', 'data:text/html,<script>alert(1)</script>'],
        ['vbscript:', 'vbscript:msgbox(1)'],
        ['file:', 'file:///etc/passwd'],
        ['ftp:', 'ftp://example.com'],
        ['a relative path', '/programs'],
        ['a dot-relative path', './page'],
        ['a hash', '#x'],
        ['a query', '?x=1'],
        ['a protocol-relative URL', '//evil.com'],
        ['a scheme-less host', 'example.com'],
        ['localhost', 'http://localhost'],
        ['localhost with a port', 'http://localhost:3000'],
        ['an empty mailto:', 'mailto:'],
        ['an empty tel:', 'tel:'],
        ['a URL with whitespace', 'https://exa mple.com'],
        ['an empty string', ''],
        ['URL with backslash', 'https://example.com\\path'],
        ['long URL', 'https://' + 'a'.repeat(2049)],
    ])('rejects %s', (_, url) => {
        expect(isSafeLinkUrl(url)).toBe(false);
    });
    /* eslint-enable no-script-url */

    describe('host as written', () => {
        it.each([
            'https://192.168.0.1',
            'http://8.8.8.8:8080/path',
            'https://sub.example.com:443/path',
            'https://приклад.укр',
            'https://example.com?q=1.2',
            'https://example.com#a.b',
        ])('accepts %s', (url) => {
            expect(isSafeLinkUrl(url)).toBe(true);
        });

        it.each([
            ['a number that the URL parser reads as IPv4', 'https://1234'],
            ['a normalized number', normalizeLinkUrl('1234')],
            ['a shortened IPv4 address', 'https://1.5'],
            ['a three-part numeric host', 'https://1.2.3'],
            ['a numeric host with a port', 'https://1.5:8080'],
            ['a scheme without slashes', 'https:example.com'],
            ['a scheme with backslashes', 'https:\\\\example.com'],
            ['user:pass@', 'https://user:pass@example.com'],
            ['IPv4 with too many parts', 'https://1.2.3.4.5'],
            ['Empty label', 'https://example..com'],
            ['Trailing dot', 'https://example.com.'],
        ])('rejects %s', (_, url) => {
            expect(isSafeLinkUrl(url)).toBe(false);
        });
    });

    describe('hostname labels', () => {
        it.each([
            'https://example.com',
            'https://sub.example.com.ua/path?q=1#x',
            'https://приклад.укр',
            'https://xn--80aikifvh.xn--j1amh',
            'https://192.168.0.1',
            'mailto:a@b.com',
            'tel:+380671234567',
        ])('accepts %s', (url) => {
            expect(isSafeLinkUrl(url)).toBe(true);
        });

        it.each([
            ['an empty first label', 'https://.com'],
            ['an empty middle label', 'https://a..b'],
            ['a trailing dot', 'https://a.b.'],
            ['an abbreviation', 'https://e.g.'],
            ['a one-letter top-level domain', 'https://example.c'],
            ['a top-level domain with a digit', 'https://example.c0m'],
            ['a numeric top-level domain', 'https://example.123'],
            ['a backslash before credentials', 'https://evil.com\\@good.com'],
            ['a backslash in the path', 'https://example.com\\path'],
            ['a backslash in mailto:', 'mailto:a\\b@c.com'],
            ['non-ASCII in TLD', 'https://example.укр'],
            ['TLD with underscore', 'https://example.co_m'],
            ['Hostname label starting with hyphen', 'https://-example.com'],
            ['Hostname label ending with hyphen', 'https://example-.com'],
        ])('rejects %s', (_, url) => {
            expect(isSafeLinkUrl(url)).toBe(false);
        });
    });
});

describe('enforceSafeAnchors', () => {
    it('forces target and rel on safe links and strips every other attribute', () => {
        const container = createContainer(
            '<a href="https://example.com" onclick="alert(1)" style="color:red" class="link" title="Title" target="_self" rel="opener">Text</a>',
        );

        enforceSafeAnchors(container);

        expect(container.innerHTML).toBe(
            '<a href="https://example.com" target="_blank" rel="noopener noreferrer">Text</a>',
        );
    });

    it('keeps the inner formatting of a safe link and does not add target to mailto:', () => {
        const container = createContainer('<a href="mailto:a@b.com"><strong>Mail</strong> us</a>');

        enforceSafeAnchors(container);

        expect(container.innerHTML).toBe('<a href="mailto:a@b.com"><strong>Mail</strong> us</a>');
    });

    it('does not add target to tel:', () => {
        const container = createContainer('<a href="tel:+380671234567">Call</a>');

        enforceSafeAnchors(container);

        expect(container.innerHTML).toBe('<a href="tel:+380671234567">Call</a>');
    });

    it.each([
        // eslint-disable-next-line no-script-url -- verifies script URLs are rejected
        ['a javascript: href', '<p>Go <a href="javascript:alert(1)">here</a>!</p>'],
        ['a data: href', '<p>Go <a href="data:text/html,x">here</a>!</p>'],
        ['a relative href', '<p>Go <a href="/programs">here</a>!</p>'],
        ['a missing href', '<p>Go <a>here</a>!</p>'],
    ])('unwraps a link with %s and keeps its text', (_, html) => {
        const container = createContainer(html);

        enforceSafeAnchors(container);

        expect(container.innerHTML).toBe('<p>Go here!</p>');
    });

    it.each([
        ['empty', '<p>A<a href="https://example.com"></a>B</p>', '<p>AB</p>'],
        ['whitespace-only', '<p>A<a href="https://example.com"> </a>B</p>', '<p>A B</p>'],
        ['line-break-only', '<p>A<a href="https://example.com"><br></a>B</p>', '<p>A<br>B</p>'],
    ])('unwraps a link with %s text', (_, html, expected) => {
        const container = createContainer(html);

        enforceSafeAnchors(container);

        expect(container.innerHTML).toBe(expected);
    });

    it('works on a document fragment', () => {
        const fragment = document.createRange().createContextualFragment('<a href="https://example.com">A</a>');

        enforceSafeAnchors(fragment);

        expect(fragment.querySelector('a')?.getAttribute('target')).toBe('_blank');
    });
});

describe('sanitizeWithSafeLinks', () => {
    it('keeps the allowed tags and safe links', () => {
        expect(
            sanitizeWithSafeLinks('<p><strong>A</strong> <a href="https://example.com" onclick="x()">B</a></p>', [
                'p',
                'strong',
            ]),
        ).toBe(
            '<p><strong>A</strong> <a href="https://example.com" target="_blank" rel="noopener noreferrer">B</a></p>',
        );
    });

    it('removes disallowed tags, scripts and unsafe links', () => {
        expect(
            // eslint-disable-next-line no-script-url -- verifies script URLs are rejected
            sanitizeWithSafeLinks('<div>A<script>alert(1)</script> <a href="javascript:alert(1)">B</a></div>', []),
        ).toBe('A B');
    });

    it('keeps the extra allowed attributes', () => {
        expect(sanitizeWithSafeLinks('<span class="x" id="y">A</span>', ['span'], ['class'])).toBe(
            '<span class="x">A</span>',
        );
    });

    it('returns an empty string for empty input', () => {
        expect(sanitizeWithSafeLinks('', ['p'])).toBe('');
    });
});
