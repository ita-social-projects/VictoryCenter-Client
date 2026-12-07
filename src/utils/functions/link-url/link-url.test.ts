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

// eslint-disable-next-line no-script-url -- verifies script URLs are rejected
const JAVASCRIPT_URL = 'javascript:alert(1)';
const NEW_TAB = `target="${LINK_TARGET}" rel="${LINK_REL}"`;

type NamedUrl = [name: string, url: string];

const createContainer = (html: string) => {
    const container = document.createElement('div');
    container.innerHTML = html;
    return container;
};

const enforce = (html: string) => {
    const container = createContainer(html);
    enforceSafeAnchors(container);
    return container.innerHTML;
};

const itAccepts = (urls: string[]) => it.each(urls)('accepts %s', (url) => expect(isSafeLinkUrl(url)).toBe(true));

const itRejects = (cases: NamedUrl[]) =>
    it.each(cases)('rejects %s', (_, url) => expect(isSafeLinkUrl(url)).toBe(false));

const unchanged = (inputs: string[]) => inputs.map((input) => [input, input]);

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

    it.each([JAVASCRIPT_URL, 'data:text/html,x', '/relative', 'ftp://a.com'])('URI regexp rejects %s', (url) => {
        expect(SAFE_LINK_URI_REGEXP.test(url)).toBe(false);
    });
});

describe('normalizeLinkUrl', () => {
    it.each(['', '   '])('returns an empty string for blank input %p', (raw) => {
        expect(normalizeLinkUrl(raw)).toBe('');
    });

    it.each([
        ['  https://example.com  ', 'https://example.com'],
        ['a@b.com', 'mailto:a@b.com'],
        ['+380 (67) 123-45-67', 'tel:+380671234567'],
        ['067 123 45 67', 'tel:0671234567'],
        ['12345', 'tel:12345'],
        ['example.com', 'https://example.com'],
        ['www.example.com/path', 'https://www.example.com/path'],
        ['example.com:8080/path', 'https://example.com:8080/path'],
        ['1234', 'https://1234'],
        ...unchanged([
            'https://example.com/path?q=1',
            'http://example.com',
            'mailto:info@example.com',
            'tel:+380671234567',
            JAVASCRIPT_URL,
        ]),
        ...unchanged(['/programs', './page', '#anchor', '?query=1', '//evil.com']),
    ])('normalizes %p to %p', (raw, expected) => {
        expect(normalizeLinkUrl(raw)).toBe(expected);
    });
});

describe('getLinkAttributes', () => {
    it.each(['https://example.com', 'http://example.com'])('returns target and rel for %s', (href) => {
        expect(getLinkAttributes(href)).toEqual({ target: LINK_TARGET, rel: LINK_REL });
    });

    it.each(['mailto:a@b.com', 'tel:+1234567890', JAVASCRIPT_URL])('returns no attributes for %s', (href) => {
        expect(getLinkAttributes(href)).toEqual({});
    });
});

describe('isSafeLinkUrl', () => {
    describe('accepted', () => {
        itAccepts([
            'https://example.com',
            'http://example.com/path?q=1#hash',
            'HTTPS://Example.com',
            'https://sub.example.com.ua/path?q=1#x',
            'https://sub.example.com:443/path',
            'https://192.168.0.1',
            'http://8.8.8.8:8080/path',
            'https://приклад.укр',
            'https://xn--80aikifvh.xn--j1amh',
            'https://example.com?q=1.2',
            'https://example.com#a.b',
            'mailto:info@example.com',
            'tel:+380671234567',
            'tel:12345',
        ]);
    });

    /* eslint-disable no-script-url -- verifies script URLs are rejected */
    describe('rejected schemes and shapes', () => {
        itRejects([
            ['javascript:', JAVASCRIPT_URL],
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
            ['a URL with whitespace', 'https://exa mple.com'],
            ['an empty string', ''],
            ['a URL with a backslash', 'https://example.com\\path'],
            ['a URL over the length limit', 'https://' + 'a'.repeat(2049)],
        ]);
    });
    /* eslint-enable no-script-url */

    describe('http(s) host', () => {
        itRejects([
            ['localhost', 'http://localhost'],
            ['localhost with a port', 'http://localhost:3000'],
            ['a number that the URL parser reads as IPv4', 'https://1234'],
            ['a normalized number', normalizeLinkUrl('1234')],
            ['a shortened IPv4 address', 'https://1.5'],
            ['a three-part numeric host', 'https://1.2.3'],
            ['a numeric host with a port', 'https://1.5:8080'],
            ['IPv4 with too many parts', 'https://1.2.3.4.5'],
            ['a scheme without slashes', 'https:example.com'],
            ['a scheme with backslashes', 'https:\\\\example.com'],
            ['an empty first label', 'https://.com'],
            ['an empty middle label', 'https://a..b'],
            ['a trailing dot', 'https://a.b.'],
            ['an abbreviation', 'https://e.g.'],
            ['a one-letter top-level domain', 'https://example.c'],
            ['a top-level domain with a digit', 'https://example.c0m'],
            ['a numeric top-level domain', 'https://example.123'],
            ['a backslash before credentials', 'https://evil.com\\@good.com'],
        ]);
    });

    describe('hostname labels', () => {
        itRejects([
            ['a label with an underscore', 'https://exa_mple.com'],
            ['a top-level domain with an underscore', 'https://example.co_m'],
            ['a label with a special character', 'https://exa!mple.com'],
            ['a label with a zero-width character', 'https://exa\u200Bmple.com'],
            ['a label starting with a hyphen', 'https://-example.com'],
            ['a label ending with a hyphen', 'https://example-.com'],
        ]);
    });

    describe('credentials', () => {
        itRejects([
            ['user:pass@', 'https://user:pass@example.com'],
            ['a user that looks like another host', 'https://google.com@evil.com'],
            ['a user without a password', 'http://user@example.com'],
        ]);
    });

    describe('mailto:', () => {
        itRejects([
            ['an empty mailto:', 'mailto:'],
            ['a mailto: without a domain', 'mailto:abc'],
            ['a mailto: with a query', 'mailto:a@b.com?bcc=c@d.com'],
            ['a mailto: with only a query', 'mailto:?bcc=c@d.com&body=x'],
            ['a mailto: with a hash', 'mailto:a@b.com#x'],
            ['a backslash in mailto:', 'mailto:a\\b@c.com'],
        ]);
    });

    describe('tel:', () => {
        itRejects([
            ['an empty tel:', 'tel:'],
            ['a tel: with letters', 'tel:abc'],
            ['a tel: that is too short', 'tel:1234'],
            ['a tel: that is too long', 'tel:+1234567890123456'],
            ['a tel: with a plus in the middle', 'tel:12+345678'],
        ]);
    });
});

describe('enforceSafeAnchors', () => {
    it('forces target and rel on safe links and strips every other attribute', () => {
        expect(
            enforce(
                '<a href="https://example.com" onclick="alert(1)" style="color:red" class="link" title="Title" target="_self" rel="opener">Text</a>',
            ),
        ).toBe(`<a href="https://example.com" ${NEW_TAB}>Text</a>`);
    });

    it.each([
        ['mailto:', '<a href="mailto:a@b.com"><strong>Mail</strong> us</a>'],
        ['tel:', '<a href="tel:+380671234567">Call</a>'],
    ])('keeps a %s link without target and rel, and its inner formatting', (_, html) => {
        expect(enforce(html)).toBe(html);
    });

    it.each([
        ['a javascript: href', `<p>Go <a href="${JAVASCRIPT_URL}">here</a>!</p>`],
        ['a data: href', '<p>Go <a href="data:text/html,x">here</a>!</p>'],
        ['a relative href', '<p>Go <a href="/programs">here</a>!</p>'],
        ['a missing href', '<p>Go <a>here</a>!</p>'],
        ['credentials in the href', '<p>Go <a href="https://google.com@evil.com">here</a>!</p>'],
        ['a mailto: href with a query', '<p>Go <a href="mailto:a@b.com?bcc=c@d.com">here</a>!</p>'],
    ])('unwraps a link with %s and keeps its text', (_, html) => {
        expect(enforce(html)).toBe('<p>Go here!</p>');
    });

    it.each([
        ['empty', '<p>A<a href="https://example.com"></a>B</p>', '<p>AB</p>'],
        ['whitespace-only', '<p>A<a href="https://example.com"> </a>B</p>', '<p>A B</p>'],
        ['line-break-only', '<p>A<a href="https://example.com"><br></a>B</p>', '<p>A<br>B</p>'],
    ])('unwraps a link with %s text', (_, html, expected) => {
        expect(enforce(html)).toBe(expected);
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
        ).toBe(`<p><strong>A</strong> <a href="https://example.com" ${NEW_TAB}>B</a></p>`);
    });

    it('removes disallowed tags, scripts and unsafe links', () => {
        expect(
            sanitizeWithSafeLinks(`<div>A<script>alert(1)</script> <a href="${JAVASCRIPT_URL}">B</a></div>`, []),
        ).toBe('A B');
    });

    it.each([
        ['credentials', '<a href="https://google.com@evil.com">A</a>'],
        ['a mailto: query', '<a href="mailto:a@b.com?bcc=c@d.com">A</a>'],
    ])('unwraps a link with %s', (_, html) => {
        expect(sanitizeWithSafeLinks(html, [])).toBe('A');
    });

    it('does not add target and rel to mailto:', () => {
        expect(sanitizeWithSafeLinks('<a href="mailto:a@b.com">A</a>', [])).toBe('<a href="mailto:a@b.com">A</a>');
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
