import { useEffect, useState } from 'react';

import { BankOutlined, CheckCircleFilled } from '@ant-design/icons';
import { Button, Flex, Skeleton, Typography } from 'antd';

import { ProviderOrganization } from '../../types';

const { Text } = Typography;

interface OrgPickerProps {
    providerName: string;
    organizations: ProviderOrganization[];
    isLoading: boolean;
    confirming: boolean;
    onConfirm: (organizationId: string) => void;
    onCancel: () => void;
    onReconnect?: () => void;
    onDisconnect?: () => void;
}

const OrgPicker = ({
    providerName,
    organizations,
    isLoading,
    confirming,
    onConfirm,
    onCancel,
    onReconnect,
    onDisconnect,
}: OrgPickerProps) => {
    const [selected, setSelected] = useState<string | null>(null);

    useEffect(() => {
        if (organizations.length === 1) setSelected(organizations[0].organizationId);
    }, [organizations]);

    const chosen = organizations.find(organization => organization.organizationId === selected);
    const empty = !isLoading && !organizations.length;

    return (
        <Flex vertical gap={16}>
            {empty ? (
                <Text className="text-textBody">
                    No {providerName} organisation was found on this login. Sign in again with the
                    Zoho user that owns your books, or disconnect to start over.
                </Text>
            ) : (
                <Text className="text-textBody">
                    Your {providerName} login can see more than one organisation. Pick the one Peko
                    should post entries to. You can change it later from Switch / manage.
                </Text>
            )}
            {isLoading && !organizations.length && <Skeleton active paragraph={{ rows: 2 }} />}
            {organizations.length > 0 && (
                <div
                    role="radiogroup"
                    aria-label={`${providerName} organisations`}
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                >
                    {organizations.map(organization => {
                        const active = organization.organizationId === selected;
                        return (
                            <button
                                key={organization.organizationId}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => setSelected(organization.organizationId)}
                                className={`flex items-center gap-3 rounded-2xl p-4 text-left transition-all ${
                                    active
                                        ? 'bg-bgLightPink ring-2 ring-danger'
                                        : 'bg-surfaceGray ring-1 ring-transparent hover:bg-white hover:shadow-[0px_1.2px_12.4px_1.1px_rgba(0,0,0,0.06)]'
                                }`}
                            >
                                <span
                                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                        active ? 'bg-white text-danger' : 'bg-white text-textBody'
                                    }`}
                                >
                                    <BankOutlined />
                                </span>
                                <span className="flex min-w-0 flex-1 flex-col">
                                    <Text className="truncate font-semibold text-textHeadings">
                                        {organization.organizationName}
                                    </Text>
                                    <Text className="text-xs text-textBody">
                                        {organization.currencyCode
                                            ? `${organization.currencyCode} · `
                                            : ''}
                                        ID {organization.organizationId}
                                    </Text>
                                </span>
                                {active && <CheckCircleFilled className="text-danger" />}
                            </button>
                        );
                    })}
                </div>
            )}
            <Flex justify="end" gap={8} wrap="wrap">
                <Button onClick={onCancel} disabled={confirming}>
                    Cancel
                </Button>
                {empty && onDisconnect && (
                    <Button danger disabled={confirming} onClick={onDisconnect}>
                        Disconnect
                    </Button>
                )}
                {empty && onReconnect ? (
                    <Button type="primary" danger loading={confirming} onClick={onReconnect}>
                        Sign in again
                    </Button>
                ) : (
                    <Button
                        type="primary"
                        danger
                        disabled={!chosen}
                        loading={confirming}
                        onClick={() => chosen && onConfirm(chosen.organizationId)}
                    >
                        {chosen ? `Connect ${chosen.organizationName}` : 'Connect'}
                    </Button>
                )}
            </Flex>
        </Flex>
    );
};

export default OrgPicker;
