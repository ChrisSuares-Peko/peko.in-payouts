// This module's tag on invoices and quotations. The backend stores it on create and uses it to
// hide the Invoicing module's documents here (and ours from Invoicing). Documents saved before
// the tag existed have none and show in both modules.
export const DOCUMENT_SERVICE = 'SALES';
