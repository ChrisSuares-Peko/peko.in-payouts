import { FormDefinition } from '@components/molecular/postpaidForm/types';
import { POSTPAID_TERMS_URL } from '@src/config-global';

const CONFIG_LINKS: Record<string, string> = { 'config.postpaidTermsUrl': POSTPAID_TERMS_URL };

export const withResolvedLinks = <T extends FormDefinition>(
    definition: T,
    links: Record<string, string> = CONFIG_LINKS
): T => ({
    ...definition,
    fields: definition.fields.map(field =>
        field.link?.hrefFrom && links[field.link.hrefFrom]
            ? { ...field, link: { ...field.link, href: links[field.link.hrefFrom] } }
            : field
    ),
});
