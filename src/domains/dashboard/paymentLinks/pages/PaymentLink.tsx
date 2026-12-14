import { useState } from 'react';

import { Col, Flex, Row } from 'antd';
import { useNavigate } from 'react-router-dom';

import { paths } from '@src/routes/paths';

import CreatePaymentLinkModal from '../components/CreatePaymentLinkModal';
import CollectPaymentSection from '../components/paymentLinkPage/CollectPaymentSection';
import PaymentLinkPageHeader from '../components/paymentLinkPage/PaymentLinkPageHeader';
import PaymentLinkStatsCards from '../components/paymentLinkPage/PaymentLinkStatsCards';
import RecentTransactionsCard from '../components/paymentLinkPage/RecentTransactionsCard';
import PaymentLinkTypePickerModal from '../components/PaymentLinkTypePickerModal';
import useGetDashboardData from '../hooks/useGetDashboardData';
import { CollectPaymentAction, PaymentLinkType } from '../types/paymentLinkTypes';

const PaymentLink = () => {
    const navigate = useNavigate();
    const [typePickerOpen, setTypePickerOpen] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [linkType, setLinkType] = useState<PaymentLinkType>('upi');

    const {
        activePaymentLinksCount,
        totalAmountThisMonth,
        transactions,
        isLoading,
        fetchDashboardData,
    } = useGetDashboardData();

    const handleCollectOptionClick = (modalType: CollectPaymentAction) => {
        if (modalType === 'createLink') setTypePickerOpen(true);
    };

    const handleTypePick = (pickedType: PaymentLinkType) => {
        setLinkType(pickedType);
        setTypePickerOpen(false);
        setModalOpen(true);
    };

    return (
        <Flex vertical gap={20} className="p-4 md:p-6">
            <PaymentLinkPageHeader
                onViewAllPaymentLinks={() => navigate(paths.paymentLinks.PaymentLinksList)}
            />

            {/* Two-column layout */}
            <Row gutter={24} align="stretch">
                {/* Left: stats + collect payment */}
                <Col xs={24} lg={16}>
                    <Flex vertical gap={24}>
                        <CollectPaymentSection onOptionClick={handleCollectOptionClick} />
                        <PaymentLinkStatsCards
                            activePaymentLinksCount={activePaymentLinksCount}
                            totalAmountThisMonth={totalAmountThisMonth}
                            isLoading={isLoading}
                        />
                    </Flex>
                </Col>

                {/* Right: Recent Transactions */}
                <Col xs={24} lg={8}>
                    <RecentTransactionsCard
                        transactions={transactions}
                        isLoading={isLoading}
                        onViewAll={() => navigate(paths.paymentLinks.Transactions)}
                    />
                </Col>
            </Row>

            <PaymentLinkTypePickerModal
                open={typePickerOpen}
                onClose={() => setTypePickerOpen(false)}
                onPick={handleTypePick}
            />

            <CreatePaymentLinkModal
                open={modalOpen}
                linkType={linkType}
                onSubmit={fetchDashboardData}
                onClose={() => setModalOpen(false)}
            />
        </Flex>
    );
};

export default PaymentLink;
