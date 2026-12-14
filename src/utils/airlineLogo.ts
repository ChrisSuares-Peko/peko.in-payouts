import { ASSETS_BASE_URL } from '@src/config-global';

// Logos are stored by IATA code in the public bucket.
export const airlineLogoUrl = (code: unknown) =>
    `${ASSETS_BASE_URL}/airline_logos/${encodeURIComponent(String(code ?? ''))}.gif`;
