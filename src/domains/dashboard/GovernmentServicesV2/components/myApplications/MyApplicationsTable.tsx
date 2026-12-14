import { ReactNode } from 'react';

import { Flex, Typography } from 'antd';

import { GovernmentServiceApplicationV2Item } from '../../apis';

const { Text } = Typography;

// Service | Legal Business Name | Entity Type | Application ID | Created | Status | Action. Service/Legal
// Business Name are capped with minmax() instead of a bare fr unit — otherwise they keep soaking up every
// bit of leftover width on a wide screen, however short their actual text is. Capping them means the row
// simply stops growing past a sensible width, leaving plain space after Action instead of stretching.
const COLS =
    'grid grid-cols-[minmax(200px,340px)_minmax(160px,280px)_150px_130px_160px_120px_180px] items-center gap-3';

const HEADERS = [
    'Service',
    'Legal Business Name',
    'Entity Type',
    'Application ID',
    'Created',
    'Status',
];

const badgeFor = (row: GovernmentServiceApplicationV2Item) =>
    row.isFormSubmissionComplete
        ? { label: 'Completed', bg: '#ecfdf5', color: '#43b75d' }
        : { label: 'Incompleted', bg: '#fffbeb', color: '#f59e0b' };

const fmtDate = (iso?: string): string =>
    iso
        ? new Date(iso).toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
          })
        : '—';

const fmtTime = (iso?: string): string =>
    iso
        ? new Date(iso).toLocaleTimeString('en-GB', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: true,
          })
        : '';

interface Props {
    rows: GovernmentServiceApplicationV2Item[];
    // The page decides each row's action (Continue / View Details / service-specific ones).
    renderAction: (row: GovernmentServiceApplicationV2Item) => ReactNode;
}

const MyApplicationsTable = ({ rows, renderAction }: Props) => (
    <div className="overflow-x-auto">
        <div className="min-w-[640px]">
            <div className={`${COLS} bg-[#fafafa] border-b border-[#eaecf0] px-[20px] h-[43px]`}>
                {HEADERS.map(header => (
                    <Text
                        key={header}
                        className="!text-[14px] !font-medium !text-[rgba(0,0,0,0.85)]"
                    >
                        {header}
                    </Text>
                ))}
                <Text className="!text-[14px] !font-medium !text-[rgba(0,0,0,0.85)] text-right">
                    Action
                </Text>
            </div>

            {rows.map(row => {
                const badge = badgeFor(row);
                const businessName = row.legalBusinessName || '—';
                const entityType = row.entityType || '—';
                return (
                    <div
                        key={row.id}
                        className={`${COLS} border-b border-[#eaecf0] px-[20px] h-[70px]`}
                    >
                        <Flex vertical className="min-w-0 pr-2">
                            <Text
                                className="!block !text-[16px] !text-black truncate"
                                title={row.serviceName ?? undefined}
                            >
                                {row.serviceName ?? 'Government Service'}
                            </Text>
                            {row.variantName && (
                                <Text className="!block !text-[12px] !text-[#94a3b8] truncate">
                                    {row.variantName}
                                </Text>
                            )}
                        </Flex>
                        <Text
                            className="!text-[15px] !text-[#1e293b] truncate pr-2"
                            title={businessName}
                        >
                            {businessName}
                        </Text>
                        <Text
                            className="!text-[15px] !text-[#1e293b] truncate pr-2"
                            title={entityType}
                        >
                            {entityType}
                        </Text>
                        <Text
                            className="!text-[15px] !text-[#1e293b] truncate pr-2"
                            title={row.applicationId ?? undefined}
                        >
                            {row.applicationId ?? '—'}
                        </Text>
                        <div className="min-w-0 pr-2">
                            <Text className="!block !text-[15px] !text-[#1e293b] truncate">
                                {fmtDate(row.createdOn)}
                            </Text>
                            <Text className="!block !text-[12px] !text-[#94a3b8] truncate">
                                {fmtTime(row.createdOn)}
                            </Text>
                        </div>
                        <div>
                            <span
                                className="inline-flex items-center justify-center rounded-[9px] w-[96px] py-[2px] text-[14px] font-medium"
                                style={{ backgroundColor: badge.bg, color: badge.color }}
                            >
                                {badge.label}
                            </span>
                        </div>
                        <div className="flex justify-end">{renderAction(row)}</div>
                    </div>
                );
            })}
        </div>
    </div>
);

export default MyApplicationsTable;
