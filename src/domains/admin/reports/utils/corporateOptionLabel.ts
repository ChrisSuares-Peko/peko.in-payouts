import { AccountInfo } from '../types/corporates';

export const corporateOptionLabel = ({ name, username }: Pick<AccountInfo, 'name' | 'username'>) =>
    [name, username].filter(Boolean).join(' - ');
