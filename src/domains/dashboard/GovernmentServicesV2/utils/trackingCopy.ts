// Tracking page wording, built from the application's own service name so every V2 service reads
// as itself. Only the lines we know more about (authority, form sections) are specific.

// Applications saved before serviceName was stored were all Trademark Registration.
export const DEFAULT_TRACKING_SERVICE_NAME = 'Trademark Registration';

export interface TrackingCopy {
    filed: string;
    notFiled: string;
    government: string;
    doneTitle: string;
    doneDescription: string;
}

// First match wins, so Objection is checked before the general Trademark rule.
const AUTHORITIES: [RegExp, string][] = [
    [/trademark|objection/i, 'The Trademark Registry'],
    [/udyam|msme/i, 'The Udyam Registration portal (Ministry of MSME)'],
    [/\bgst\b/i, 'The GST department'],
    [/digital signature|\bdsc\b/i, 'The Certifying Authority'],
];

const FORM_SECTIONS: [RegExp, string][] = [
    [/objection/i, 'Application, Objection and Proof details'],
    [/expedited/i, 'Application and Declaration details'],
    [/trademark/i, 'Applicant, Trademark and Logo details'],
    [/udyam|msme/i, 'Enterprise, Address and Activity details'],
];

const DONE: [RegExp, { title: string; description: string }][] = [
    [/objection/i, { title: 'Objection Resolved', description: 'The Registry has decided on your reply.' }],
    [/trademark/i, { title: 'Trademark Registered', description: 'Registration certificate issued.' }],
    [/udyam|msme/i, { title: 'UDYAM Registered', description: 'Udyam Registration Certificate issued.' }],
    [/digital signature|\bdsc\b/i, { title: 'DSC Issued', description: 'Your Digital Signature Certificate is issued.' }],
];

const firstMatch = <T>(rules: [RegExp, T][], name: string) => rules.find(([pattern]) => pattern.test(name))?.[1];

// "X Registration" -> "X Registered"; anything else -> "X Completed".
const doneFor = (name: string) =>
    firstMatch(DONE, name) ??
    (/registration$/i.test(name)
        ? { title: name.replace(/registration$/i, 'Registered'), description: 'Registration certificate issued.' }
        : { title: `${name} Completed`, description: 'Your application has been completed.' });

export const buildTrackingCopy = (serviceName?: string | null): TrackingCopy => {
    const name = serviceName?.trim() || DEFAULT_TRACKING_SERVICE_NAME;
    const authority = firstMatch(AUTHORITIES, name) ?? 'The concerned authority';
    const sections = firstMatch(FORM_SECTIONS, name);
    const done = doneFor(name);
    return {
        filed: `Your ${name} filing was submitted to our filing partner.`,
        notFiled: sections
            ? `Complete the filing form (${sections}) to submit your application.`
            : 'Complete the filing form to submit your application.',
        government: `${authority} reviews your application once it has been filed.`,
        doneTitle: done.title,
        doneDescription: done.description,
    };
};
