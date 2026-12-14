import React, { ReactNode } from 'react';

import { InfoCircleOutlined } from '@ant-design/icons';
import { Card, Col, Flex, Row, Tag, Tooltip, Typography } from 'antd';

import { STATUS_META, dayDate, eventTypeSummary, formatDays, statusLabel } from './leaveText';
import {
    EventLeaveType,
    LeaveActivityStatus,
    LeaveOverview,
    YearlyLeaveBalance,
} from '../../types';

const { Text, Link } = Typography;

// ESS → Leave → Overview cards, as in the prototype: a card per yearly leave type, a grey card
// per per-event type, and the two side cards (Upcoming leave, Next public holiday).

export const InfoTip = ({ title, label }: { title: ReactNode; label: string }) => (
    <Tooltip title={title}>
        <Text type="secondary" className="cursor-help text-[13px]" aria-label={label}>
            <InfoCircleOutlined />
        </Text>
    </Tooltip>
);

/** A status pill; a request waiting for approval says who has it ("With Arjun Mehta"). */
export const LeaveStatusTag = ({
    status,
    waitingFor = null,
}: {
    status: LeaveActivityStatus;
    waitingFor?: string | null;
}) => {
    const meta = STATUS_META[status];
    return meta ? (
        <Tag color={meta.color} bordered={false} className="m-0">
            {statusLabel(status, waitingFor)}
        </Tag>
    ) : null;
};

const cardClass = 'h-full w-full shadow-sm';
const cardBody = { body: { padding: '16px 20px', height: '100%' } };

/** A number card (Leave type details): label, big value, small line under it. */
export const StatCard = ({
    label,
    value,
    note,
}: {
    label: string;
    value: ReactNode;
    note?: ReactNode;
}) => (
    <Card className={cardClass} styles={cardBody}>
        <Flex vertical gap={4} align="start" className="h-full">
            <Text className="text-[13px] text-titleText">{label}</Text>
            <Text className="whitespace-nowrap tabular-nums">{value}</Text>
            {note && <Text className="text-[13px] text-titleText">{note}</Text>}
        </Flex>
    </Card>
);

const CardLink = ({ children, onClick }: { children: ReactNode; onClick: () => void }) => (
    <Link className="text-[13px] font-medium" onClick={onClick}>
        {children}
    </Link>
);

const YearlyCard = ({
    balance,
    onView,
}: {
    balance: YearlyLeaveBalance;
    onView: (typeId: string) => void;
}) => (
    <Card className={cardClass} styles={cardBody}>
        <Flex vertical gap={4} align="start" className="h-full">
            <Text className="w-full truncate text-[13px] text-titleText" title={balance.name}>
                {balance.name}
            </Text>
            <Text className="whitespace-nowrap tabular-nums">
                <span className="text-[22px] font-medium leading-7 text-valueText">
                    {formatDays(balance.available)}
                </span>
                <span className="text-[13px] text-titleText">
                    {' '}
                    / {formatDays(balance.total)} days
                </span>
            </Text>
            {balance.notAvailable && (
                <Text type="warning" className="text-xs">
                    Not available during probation
                </Text>
            )}
            <div className="mt-0.5">
                <CardLink onClick={() => onView(balance.id)}>View details ›</CardLink>
            </div>
        </Flex>
    </Card>
);

/** Comp off: what's left (earned, not expired, not used or waiting) and the next expiry. */
const CompOffCard = ({
    compOff,
    onView,
}: {
    compOff: NonNullable<LeaveOverview['compOff']>;
    onView: (typeId: string) => void;
}) => (
    <Card className={cardClass} styles={cardBody}>
        <Flex vertical gap={4} align="start" className="h-full">
            <Text className="w-full truncate text-[13px] text-titleText">Comp off</Text>
            <Text className="whitespace-nowrap tabular-nums">
                <span className="text-[22px] font-medium leading-7 text-valueText">
                    {formatDays(compOff.available)}
                </span>
                <span className="text-[13px] text-titleText"> available</span>
            </Text>
            {compOff.nextExpiry && (
                <Text className="text-xs text-titleText">
                    {formatDays(compOff.nextExpiry.days)} expires {dayDate(compOff.nextExpiry.date)}
                </Text>
            )}
            {compOff.typeId && (
                <div className="mt-0.5">
                    <CardLink onClick={() => onView(compOff.typeId as string)}>
                        View details ›
                    </CardLink>
                </div>
            )}
        </Flex>
    </Card>
);

const EventCard = ({
    type,
    onApply,
}: {
    type: EventLeaveType;
    onApply: (typeId: string) => void;
}) => {
    const { amount, counting } = eventTypeSummary(type);
    return (
        <Card className={`${cardClass} bg-bgGray`} styles={cardBody}>
            <Flex vertical gap={4} align="start" className="h-full">
                <Text className="w-full truncate text-[13px] text-titleText" title={type.name}>
                    {type.name}
                </Text>
                <Text className="text-sm font-medium text-valueText">{amount}</Text>
                <Text className="text-[13px] text-titleText">{counting} · apply when needed</Text>
                <div className="mt-0.5">
                    <CardLink onClick={() => onApply(type.id)}>Apply ›</CardLink>
                </div>
            </Flex>
        </Card>
    );
};

const SideCard = ({
    title,
    children,
    action,
}: {
    title: string;
    children: ReactNode;
    action: ReactNode;
}) => (
    <Card className={cardClass} styles={cardBody}>
        <Flex vertical gap={8} className="h-full">
            <Text className="text-[13px] text-titleText">{title}</Text>
            {children}
            <div className="mt-auto">{action}</div>
        </Flex>
    </Card>
);

const UpcomingCard = ({
    upcoming,
    onSeeRequests,
    onOpenRequest,
}: {
    upcoming: LeaveOverview['upcoming'];
    onSeeRequests: () => void;
    onOpenRequest: (leaveId: string) => void;
}) => (
    <SideCard
        title="Upcoming leave"
        action={<CardLink onClick={onSeeRequests}>See all requests ›</CardLink>}
    >
        {upcoming ? (
            // Opens the request in the drawer.
            <Flex
                vertical
                gap={4}
                align="start"
                role="button"
                tabIndex={0}
                className="cursor-pointer"
                onClick={() => onOpenRequest(upcoming.id)}
                onKeyDown={event => {
                    if (event.key === 'Enter') onOpenRequest(upcoming.id);
                }}
            >
                <Text className="text-sm font-medium text-valueText">
                    {upcoming.start === upcoming.end
                        ? dayDate(upcoming.start)
                        : `${dayDate(upcoming.start)} – ${dayDate(upcoming.end)}`}
                </Text>
                {/* The status sits beside the type and days, so this card stays as tall as the others. */}
                <Flex align="center" gap={8} wrap>
                    <Text className="text-xs text-titleText">
                        {upcoming.typeName} · {formatDays(upcoming.days)}{' '}
                        {upcoming.days === 1 ? 'day' : 'days'}
                        {upcoming.halfDaySelection ? ' (half days)' : ''}
                    </Text>
                    <LeaveStatusTag status={upcoming.status} waitingFor={upcoming.waitingFor} />
                </Flex>
            </Flex>
        ) : (
            <Text className="text-sm text-titleText">Nothing planned.</Text>
        )}
    </SideCard>
);

const HolidayCard = ({
    holiday,
    onSeeHolidays,
}: {
    holiday: LeaveOverview['nextHoliday'];
    onSeeHolidays: () => void;
}) => {
    let when = '';
    if (holiday)
        when =
            holiday.inDays === 0
                ? 'today'
                : `in ${holiday.inDays} ${holiday.inDays === 1 ? 'day' : 'days'}`;
    return (
        <SideCard
            title="Next public holiday"
            action={<CardLink onClick={onSeeHolidays}>See all holidays ›</CardLink>}
        >
            {holiday ? (
                <Flex vertical gap={2}>
                    <Text className="text-sm font-medium text-valueText">{holiday.title}</Text>
                    <Text className="text-xs text-titleText">
                        {dayDate(holiday.date)} · {when}
                    </Text>
                </Flex>
            ) : (
                <Text className="text-sm text-titleText">No more holidays this year.</Text>
            )}
        </SideCard>
    );
};

type GridProps = {
    overview: LeaveOverview;
    onApplyEvent: (typeId: string) => void;
    onViewDetails: (typeId: string) => void;
    onSeeRequests: () => void;
    onSeeHolidays: () => void;
    onOpenRequest: (leaveId: string) => void;
};

/**
 * The card grid. By number of leave cards: 1–2 → one row with the side cards at the end;
 * 3–4 → leave cards 2 across with the side cards stacked on the right; 5 or more → 3 across.
 * Phones: 2 columns, side cards after the leave cards. Cards in a row share a height.
 */
export const LeaveCardGrid = ({
    overview,
    onApplyEvent,
    onViewDetails,
    onSeeRequests,
    onSeeHolidays,
    onOpenRequest,
}: GridProps) => {
    const leaveCards = [
        ...overview.yearly.map(balance => (
            <YearlyCard key={balance.id} balance={balance} onView={onViewDetails} />
        )),
        ...(overview.compOff?.show
            ? [<CompOffCard key="comp-off" compOff={overview.compOff} onView={onViewDetails} />]
            : []),
        ...overview.events.map(type => (
            <EventCard key={type.id} type={type} onApply={onApplyEvent} />
        )),
    ];
    const sideCards = [
        <UpcomingCard
            key="upcoming"
            upcoming={overview.upcoming}
            onSeeRequests={onSeeRequests}
            onOpenRequest={onOpenRequest}
        />,
        <HolidayCard key="holiday" holiday={overview.nextHoliday} onSeeHolidays={onSeeHolidays} />,
    ];
    const count = leaveCards.length;

    if (count <= 2) {
        const span = 24 / (count + 2);
        return (
            <Row gutter={[16, 16]}>
                {[...leaveCards, ...sideCards].map(card => (
                    <Col key={card.key} xs={12} md={span} className="flex">
                        {card}
                    </Col>
                ))}
            </Row>
        );
    }

    // Both sides are grids with equal-height rows stretched to the same total height, so every
    // card in a row lines up — the leave cards on the left and the side cards on the right.
    const leftSpan = count <= 4 ? 16 : 18;
    const leftColumns = count <= 4 ? 'md:grid-cols-2' : 'md:grid-cols-3';
    return (
        <Row gutter={[16, 16]}>
            <Col xs={24} md={leftSpan} className="flex">
                <div className={`grid w-full auto-rows-fr grid-cols-2 gap-4 ${leftColumns}`}>
                    {leaveCards}
                </div>
            </Col>
            <Col xs={24} md={24 - leftSpan} className="flex">
                <div className="grid w-full auto-rows-fr grid-cols-2 gap-4 md:grid-cols-1">
                    {sideCards}
                </div>
            </Col>
        </Row>
    );
};
