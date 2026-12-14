// This module's tag on invoices, quotations and recurring schedules. The backend stores it on
// create and uses it to hide the Sales module's documents here (and ours from Sales).
// Documents saved before the tag existed have none and show in both modules.
export const DOCUMENT_SERVICE = 'INVOICING';
