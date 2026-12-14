import { ReactNode } from 'react';

import { Button, ButtonProps, Col, Flex, Row } from 'antd';

export type SummaryActionKind = 'primary' | 'default' | 'outlined';

export type SummaryAction = {
    label: string;
    onClick: () => void;
    icon?: ReactNode;
    kind?: SummaryActionKind;
    large?: boolean;
};

type SummaryActionsProps = {
    main?: SummaryAction;
    pair?: [SummaryAction, SummaryAction];
    link?: SummaryAction;
};

const KIND_PROPS: Record<SummaryActionKind, ButtonProps> = {
    primary: { type: 'primary' },
    default: { type: 'default' },
    outlined: { color: 'primary', variant: 'outlined' },
};

const ActionButton = ({ action }: { action: SummaryAction }) => (
    <Button
        block
        {...KIND_PROPS[action.kind ?? 'default']}
        size={action.large ? 'large' : 'middle'}
        icon={action.icon}
        onClick={action.onClick}
        className="text-[14px] font-medium"
    >
        {action.label}
    </Button>
);

const SummaryActions = ({ main, pair, link }: SummaryActionsProps) => (
    <Flex vertical>
        {pair && (
            <Row gutter={8}>
                {pair.map(action => (
                    <Col span={12} key={action.label}>
                        <ActionButton action={action} />
                    </Col>
                ))}
            </Row>
        )}
        {main && <ActionButton action={main} />}
        {link && (
            <Flex justify="center" className="mt-2.5">
                <Button
                    color="primary"
                    variant="link"
                    size="small"
                    onClick={link.onClick}
                    className="font-medium"
                >
                    {link.label}
                </Button>
            </Flex>
        )}
    </Flex>
);

export default SummaryActions;
