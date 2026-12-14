import { ReactNode } from 'react';

import { Button, Card, Flex } from 'antd';

import { InfoTip } from './leaveTypes/LeaveTypeFields';

// Shared pieces of the Leave settings pages (Configuration, Approvals): a titled panel with
// its ⓘ tooltip, and the Discard changes / Save settings footer.

export const SettingsPanel = ({
    title,
    tip,
    children,
}: {
    title: string;
    tip: ReactNode;
    children: ReactNode;
}) => (
    <Card
        size="small"
        title={
            <Flex align="center" gap={6}>
                <span>{title}</span>
                <InfoTip title={tip} label={`About ${title}`} />
            </Flex>
        }
    >
        {children}
    </Card>
);

type SettingsFooterProps = {
    dirty: boolean;
    saving: boolean;
    onDiscard: () => void;
    onSave: () => void;
};

export const SettingsFooter = ({ dirty, saving, onDiscard, onSave }: SettingsFooterProps) => (
    <Flex justify="end" gap={8}>
        <Button disabled={!dirty || saving} onClick={onDiscard}>
            Discard changes
        </Button>
        <Button type="primary" danger disabled={!dirty} loading={saving} onClick={onSave}>
            Save settings
        </Button>
    </Flex>
);
