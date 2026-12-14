export type LabelledCorporate = {
    name?: string | null;
    contactPersonName?: string | null;
    username?: string | null;
};

export const corporateLabel = (
    corporate: LabelledCorporate | null | undefined,
    corporateId: string | number | null | undefined
) =>
    corporate?.name ||
    corporate?.contactPersonName ||
    corporate?.username ||
    `Corporate #${corporateId ?? '–'}`;

export const corporateAccountNumber = (corporate: LabelledCorporate | null | undefined) =>
    (corporate?.name || corporate?.contactPersonName ? corporate?.username : null) ?? null;
