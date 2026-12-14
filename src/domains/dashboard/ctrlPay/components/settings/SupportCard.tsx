import { Button, Flex, Image, Skeleton, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import SectionCard from '@domains/dashboard/corporateCards/components/common/SectionCard';
import { mail, phone, whatsapp } from '@domains/dashboard/needHelp/assets';
import { useLatestTicket } from '@domains/dashboard/needHelp/hooks/useLatestTicket';
import { paths } from '@src/routes/paths';
import { checkSubServiceAccessCorporate } from '@utils/checkAccess';
import { formattedDateTime } from '@utils/dateFormat';

import { SUPPORT_CONTACT, SUPPORT_TICKET_MODULE } from '../../utils/constants';

const { Text } = Typography;

const CONTACTS = [
    {
        key: 'phone',
        icon: phone,
        label: 'Call us at',
        value: SUPPORT_CONTACT.phone,
        href: SUPPORT_CONTACT.phoneHref,
    },
    {
        key: 'email',
        icon: mail,
        label: 'Write to us on',
        value: SUPPORT_CONTACT.email,
        href: `mailto:${SUPPORT_CONTACT.email}`,
    },
    {
        key: 'whatsapp',
        icon: whatsapp,
        label: 'Chat with us on',
        value: 'WhatsApp',
        href: SUPPORT_CONTACT.whatsappHref,
    },
];

const SupportCard = () => {
    const navigate = useNavigate();
    const canRaiseTicket = checkSubServiceAccessCorporate('Need Help', 'Tickets');
    const lastQuery = useLatestTicket(SUPPORT_TICKET_MODULE, canRaiseTicket);

    const renderLastQuery = () => {
        if (lastQuery.isLoading) return <Skeleton.Input active size="small" />;
        if (lastQuery.hasFailed) return null;
        return (
            <Text className="text-sm text-textGreyLight">
                {lastQuery.lastRaisedAt
                    ? `Last query raised on ${formattedDateTime(new Date(lastQuery.lastRaisedAt))}`
                    : 'No queries raised yet'}
            </Text>
        );
    };

    return (
        <SectionCard title="Support" subtitle="Our team is here to help with the wallet.">
            <Flex vertical gap={16}>
                <div className="flex flex-col gap-3">
                    {CONTACTS.map(contact => (
                        <a
                            key={contact.key}
                            href={contact.href}
                            target={contact.key === 'phone' ? undefined : '_blank'}
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 rounded-xl border border-borderCard p-3 text-inherit no-underline hover:border-borderPrimaryLight hover:no-underline"
                        >
                            <Image src={contact.icon} preview={false} width={28} alt="" />
                            <div className="flex min-w-0 flex-col">
                                <Text className="text-xs text-textGreyLight">{contact.label}</Text>
                                <Text className="truncate text-sm font-medium text-textHeadings">
                                    {contact.value}
                                </Text>
                            </div>
                        </a>
                    ))}
                </div>
                {canRaiseTicket && (
                    <Flex
                        wrap
                        gap={12}
                        align="center"
                        justify="space-between"
                        className="border-t border-borderDivider pt-4"
                    >
                        {renderLastQuery()}
                        <Button
                            className="ml-auto font-medium"
                            onClick={() =>
                                navigate(paths.dashboard.needHelp, {
                                    state: {
                                        raiseTicket: true,
                                        ticketModule: SUPPORT_TICKET_MODULE,
                                    },
                                })
                            }
                        >
                            Raise a query
                        </Button>
                    </Flex>
                )}
            </Flex>
        </SectionCard>
    );
};

export default SupportCard;
