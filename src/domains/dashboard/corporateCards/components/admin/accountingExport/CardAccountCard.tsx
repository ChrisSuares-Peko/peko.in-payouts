import { useState } from 'react';

import { CheckCircleFilled, SyncOutlined } from '@ant-design/icons';
import { Button, Flex, Input, Radio, Select, Typography } from 'antd';

import StatusPill from '../../../../Reports/accountingExport/components/common/StatusPill';
import { SelectOption } from '../../../../Reports/accountingExport/hooks/useChart';
import { CardAccount, CardAccountPayload } from '../../../../Reports/accountingExport/types';
import { CARD_CLASS } from '../../../../Reports/accountingExport/utils/ui';

const { Text, Title } = Typography;

type Mode = 'create' | 'existing';

interface CardAccountCardProps {
    cardAccount: CardAccount | null;
    suggestedName: string;
    bankOptions: SelectOption[];
    chartLoading: boolean;
    saving: boolean;
    disabled?: boolean;
    onSave: (selection: CardAccountPayload) => Promise<boolean>;
    onSyncChart: () => void;
}

const CardAccountCard = ({
    cardAccount,
    suggestedName,
    bankOptions,
    chartLoading,
    saving,
    disabled = false,
    onSave,
    onSyncChart,
}: CardAccountCardProps) => {
    const [changeRequested, setChangeRequested] = useState(false);
    const [mode, setMode] = useState<Mode>(cardAccount ? 'existing' : 'create');
    const [name, setName] = useState(suggestedName);
    const [accountId, setAccountId] = useState<string | undefined>(cardAccount?.id);
    const [knownAccountId, setKnownAccountId] = useState<string | null>(cardAccount?.id ?? null);
    if ((cardAccount?.id ?? null) !== knownAccountId) {
        setKnownAccountId(cardAccount?.id ?? null);
        setMode(cardAccount ? 'existing' : 'create');
        setAccountId(cardAccount?.id);
        setChangeRequested(false);
    }
    const editing = !cardAccount || changeRequested;

    const busy = disabled || saving;
    const trimmed = name.trim();
    const canSave = !busy && (mode === 'create' ? trimmed.length >= 2 : Boolean(accountId));

    const save = async () => {
        const selection: CardAccountPayload =
            mode === 'create' ? { create: { name: trimmed } } : { accountId: accountId ?? '' };
        const ok = await onSave(selection);
        if (ok) setChangeRequested(false);
    };

    const startChange = () => {
        setMode('existing');
        setAccountId(cardAccount?.id);
        setChangeRequested(true);
    };

    if (!editing && cardAccount) {
        return (
            <section className={`flex flex-wrap items-center gap-4 px-6 py-4 ${CARD_CLASS}`}>
                <CheckCircleFilled className="text-xl text-success" />
                <Flex vertical className="min-w-0 flex-[1_1_240px]">
                    <Text className="text-xs uppercase tracking-wide text-textBody">
                        Paid through
                    </Text>
                    <Text className="font-medium text-textHeadings">{cardAccount.name}</Text>
                </Flex>
                <StatusPill tone="success" label="Card account" />
                <Button onClick={startChange} disabled={disabled}>
                    Change
                </Button>
            </section>
        );
    }

    return (
        <section className={`flex flex-col gap-4 p-6 ${CARD_CLASS}`}>
            <Flex vertical gap={2}>
                <Title level={5} className="!mb-0 !text-base !font-semibold !text-textHeadings">
                    Corporate card account
                </Title>
                <Text className="text-textBody">
                    Every card spend is posted as paid through this account in your books. Create it
                    now, or pick the account you already use for the card.
                </Text>
            </Flex>
            <Radio.Group
                value={mode}
                disabled={busy}
                onChange={event => setMode(event.target.value as Mode)}
            >
                <Radio value="create">Create an account in Zoho Books</Radio>
                <Radio value="existing">Use an existing account</Radio>
            </Radio.Group>
            {mode === 'create' ? (
                <Input
                    aria-label="Account name"
                    value={name}
                    maxLength={100}
                    disabled={busy}
                    className="max-w-[420px]"
                    onChange={event => setName(event.target.value)}
                />
            ) : (
                <Flex wrap="wrap" align="center" gap={8}>
                    <Select
                        aria-label="Existing account"
                        showSearch
                        optionFilterProp="label"
                        placeholder="Pick a bank, credit card or cash account"
                        options={bankOptions}
                        value={accountId}
                        loading={chartLoading}
                        disabled={busy}
                        className="w-full max-w-[420px] flex-1"
                        popupMatchSelectWidth={false}
                        onChange={setAccountId}
                    />
                    <Button
                        type="link"
                        danger
                        icon={<SyncOutlined spin={chartLoading} />}
                        disabled={disabled || chartLoading}
                        onClick={onSyncChart}
                    >
                        Don&apos;t see it? Sync chart
                    </Button>
                </Flex>
            )}
            <Flex wrap="wrap" gap={8}>
                <Button type="primary" danger loading={saving} disabled={!canSave} onClick={save}>
                    Save card account
                </Button>
                {cardAccount && (
                    <Button disabled={saving} onClick={() => setChangeRequested(false)}>
                        Cancel
                    </Button>
                )}
            </Flex>
        </section>
    );
};

export default CardAccountCard;
