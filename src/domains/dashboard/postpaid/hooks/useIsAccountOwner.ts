import { useAppSelector } from '@src/hooks/store';

export const isAccountOwner = (auth: { role?: string; subCorporateId?: number | null }) =>
    String(auth.role || '').toLowerCase() === 'corporate' && !auth.subCorporateId;

const useIsAccountOwner = () => useAppSelector(state => isAccountOwner(state.reducer.auth));

export default useIsAccountOwner;
