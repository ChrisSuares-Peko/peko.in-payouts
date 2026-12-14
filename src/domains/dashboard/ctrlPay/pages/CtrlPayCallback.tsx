import { useEffect, useRef } from 'react';

import { Spin, Typography } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useAppDispatch } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import { failureMessage } from '../api/errors';
import { completeCtrlPaySignIn } from '../api/onboardingApi';

const { Text } = Typography;

const CtrlPayCallback = () => {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const started = useRef(false);

    useEffect(() => {
        if (started.current) return;
        started.current = true;

        const code = params.get('code');
        const state = params.get('state');
        const backToCtrlPay = () => navigate(paths.dashboard.ctrlPay, { replace: true });

        if (params.get('error') || !code || !state) {
            dispatch(
                showToast({
                    variant: 'info',
                    description: 'CTRLPay sign-in was not completed. You can try again any time.',
                })
            );
            backToCtrlPay();
            return;
        }

        completeCtrlPaySignIn(code, state)
            .then(() => {
                dispatch(showToast({ variant: 'success', description: 'Signed in to CTRLPay.' }));
            })
            .catch(error => {
                const message = failureMessage(error);
                if (message) dispatch(showToast({ variant: 'error', description: message }));
            })
            .finally(backToCtrlPay);
    }, [dispatch, navigate, params]);

    return (
        <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
            <Spin size="large" />
            <Text className="text-sm text-textBody">Finishing your CTRLPay sign-in…</Text>
        </div>
    );
};

export default CtrlPayCallback;
