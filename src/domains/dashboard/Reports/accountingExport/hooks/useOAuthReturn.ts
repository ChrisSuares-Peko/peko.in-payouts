import { useEffect, useRef } from 'react';

import { useLocation, useNavigate } from 'react-router-dom';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { ProviderSlug } from '../types';
import { providerMeta } from '../utils/providers';
import { OAUTH_RETURN_PARAMS, OAuthReturnResult } from '../utils/tabs';

interface Options {
    ready: boolean;
    onSelectOrganization: (slug: ProviderSlug) => void;
}

const REASON_TEXT: Record<string, string> = {
    state: 'the sign-in link had expired. Please try again.',
    denied: 'access was not granted in Zoho.',
    access_denied: 'access was not granted in Zoho.',
    connector: 'the accounting connector did not respond. Please try again.',
    auth: 'Zoho rejected the sign-in. Please try again.',
    'no-organization':
        'this Zoho login has no Zoho Books organisation. Sign in with the Zoho user that owns your books.',
};

export const useOAuthReturn = ({ ready, onSelectOrganization }: Options) => {
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const handled = useRef(false);

    useEffect(() => {
        if (handled.current || !ready) return;
        const params = new URLSearchParams(location.search);
        const slug = params.get(OAUTH_RETURN_PARAMS.integration) as ProviderSlug | null;
        const result = params.get(OAUTH_RETURN_PARAMS.result) as OAuthReturnResult | null;
        if (!slug || !result) return;
        handled.current = true;
        const { name } = providerMeta(slug);
        if (result === 'connected') {
            dispatch(
                showToast({ description: `${name} connected successfully`, variant: 'success' })
            );
        } else if (result === 'select-org') {
            onSelectOrganization(slug);
        } else {
            const reason = params.get(OAUTH_RETURN_PARAMS.reason) ?? '';
            const detail = REASON_TEXT[reason] ?? (reason ? `(${reason})` : '');
            dispatch(
                showToast({
                    description: `${name} connection failed${detail ? `: ${detail}` : ''}`,
                    variant: 'error',
                })
            );
        }
        params.delete(OAUTH_RETURN_PARAMS.integration);
        params.delete(OAUTH_RETURN_PARAMS.result);
        params.delete(OAUTH_RETURN_PARAMS.reason);
        navigate({ search: params.toString() }, { replace: true });
    }, [ready, location.search, navigate, dispatch, onSelectOrganization]);
};
