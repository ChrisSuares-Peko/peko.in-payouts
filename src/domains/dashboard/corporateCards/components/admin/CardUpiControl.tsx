import { useState } from 'react';

import { Switch, Typography } from 'antd';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { useCardUpiApi } from '../../hooks/admin/useCardUpiApi';
import { UPI_LINKED, UPI_SETTING_UP } from '../../utils/cardsData';

const { Text } = Typography;

interface CardUpiControlProps {
    cardKey: string;
    initialEnabled: boolean;
    /** The issuer was slow and the backend is still finishing the setup. */
    initialSettingUp?: boolean;
    /** False for a frozen or terminating card: UPI can still be turned off, not on. */
    canEnable: boolean;
    onChanged?: () => void;
}

/** Saves on toggle, apart from the limits form: it calls the issuer. */
const CardUpiControl = ({
    cardKey,
    initialEnabled,
    initialSettingUp = false,
    canEnable,
    onChanged,
}: CardUpiControlProps) => {
    const dispatch = useAppDispatch();
    const { submitUpi, isLoading } = useCardUpiApi();
    const [enabled, setEnabled] = useState(initialEnabled);
    const [settingUp, setSettingUp] = useState(initialSettingUp);

    // A refusal (UPI on another of the holder's cards) comes back as an error; the client shows it.
    const apply = async (next: boolean) => {
        const res = await submitUpi(cardKey, next);
        if (!res) return;
        const pending = res.data?.upiStatus === UPI_SETTING_UP;
        setEnabled(res.data?.upiStatus === UPI_LINKED);
        setSettingUp(pending);
        dispatch(showToast({ variant: pending ? 'info' : 'success', description: res.message }));
        onChanged?.();
    };

    return (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-borderCard p-4">
            <div className="flex flex-col gap-0.5">
                <Text className="text-sm font-semibold text-textHeadings">UPI payments</Text>
                <Text className="text-xs text-textBody">
                    Let this card pay through UPI. Each cardholder can have UPI on one card only. To
                    move it to another of their cards, terminate the card that has it.
                </Text>
                <Text className="text-xs text-textBody">
                    To pay with UPI, the cardholder downloads the PlusPay app from the App Store or
                    Play Store and registers with the same mobile number as this card.
                </Text>
                {settingUp && (
                    <Text className="text-xs font-medium text-textHeadings">
                        Setting up UPI with the card issuer. This can take a few minutes. You can
                        close this window and check again later.
                    </Text>
                )}
            </div>
            <Switch
                checked={enabled || settingUp}
                loading={isLoading}
                disabled={settingUp || (!enabled && !canEnable)}
                onChange={next => apply(next)}
            />
        </div>
    );
};

export default CardUpiControl;
