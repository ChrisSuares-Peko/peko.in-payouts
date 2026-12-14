import { ReloadOutlined } from '@ant-design/icons';
import { Button, Flex, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import pekoPostpaidIcon from '../../../postpaid/assets/pekoPostpaid.svg';
import Note from '../../../postpaid/components/common/Note';
import StatusTag from '../../../postpaid/components/common/StatusTag';
import { PostpaidEligibility } from '../../../postpaid/types';
import { OptionState } from '../../utils/postpaidCheckout';
import { OptionAction, optionCopy } from '../../utils/postpaidOptionCopy';
import PaymentMethodRow from '../PaymentMethodRow';
import { PaymentRowSkeleton } from '../PaymentRowSkeleton';
import PostpaidImpactPanel from './PostpaidImpactPanel';

export type PostpaidPaymentOptionProps = {
    state: OptionState;
    eligibility: PostpaidEligibility | null;
    payable: number;
    serviceKey: string;
    serviceName?: string;
    selected: boolean;
    busy: boolean;
    onSelect: () => void;
    onRetry: () => void;
};

const ActionLink = ({ action, onRetry }: { action: OptionAction; onRetry: () => void }) => {
    const navigate = useNavigate();
    return (
        <Button
            type="link"
            size="small"
            className="px-0"
            icon={action.retry ? <ReloadOutlined /> : undefined}
            onClick={event => {
                event.stopPropagation();
                if (action.retry) onRetry();
                else if (action.path) navigate(action.path);
            }}
        >
            {action.label}
        </Button>
    );
};

const PostpaidPaymentOption = ({
    state,
    eligibility,
    payable,
    serviceKey,
    serviceName,
    selected,
    busy,
    onSelect,
    onRetry,
}: PostpaidPaymentOptionProps) => {
    if (state === 'loading') {
        return (
            <>
                <PaymentRowSkeleton />
                <Typography.Text className="sr-only">Loading Peko Postpaid</Typography.Text>
            </>
        );
    }

    const copy = optionCopy(state, eligibility, payable, serviceKey, serviceName);
    const trailing = (
        <Flex align="center" gap={8} className="shrink-0">
            {copy.tag && <StatusTag tone={copy.tag.tone} label={copy.tag.label} />}
            {copy.action && <ActionLink action={copy.action} onRetry={onRetry} />}
        </Flex>
    );

    const isChecked = copy.selectable && selected;
    const showPanel = isChecked && Boolean(eligibility);
    const hasExtra = Boolean(copy.note) || showPanel;
    const row = (
        <PaymentMethodRow
            label="Peko Postpaid"
            icon={pekoPostpaidIcon}
            subLabel={copy.subLabel}
            trailing={copy.tag || copy.action ? trailing : undefined}
            selectable={copy.selectable}
            checked={isChecked}
            disabled={copy.disabled || (copy.selectable && busy)}
            framed={!hasExtra}
            handleSelection={copy.selectable && !copy.disabled ? onSelect : () => undefined}
        />
    );
    if (!hasExtra) return row;

    const frame = isChecked
        ? 'border-lightRed bg-[#fff6f6] shadow-[0_1.656px_8.282px_rgba(0,0,0,0.06)]'
        : `border-slate-200 ${copy.disabled ? 'bg-slate-50' : 'bg-white'}`;

    return (
        <Flex vertical className={`rounded-xl border ${frame}`}>
            {row}
            <Flex vertical gap={10} className="border-t border-slate-200 px-3.5 pb-3.5 pt-3">
                {copy.note && (
                    <Note
                        tone={copy.note.tone}
                        message={copy.note.title}
                        action={
                            copy.note.action ? (
                                <ActionLink action={copy.note.action} onRetry={onRetry} />
                            ) : undefined
                        }
                    >
                        {copy.note.text && (
                            <Typography.Text className="text-sm text-textBody">
                                {copy.note.text}
                            </Typography.Text>
                        )}
                    </Note>
                )}
                {showPanel && eligibility && (
                    <PostpaidImpactPanel eligibility={eligibility} payable={payable} />
                )}
            </Flex>
        </Flex>
    );
};

export default PostpaidPaymentOption;
