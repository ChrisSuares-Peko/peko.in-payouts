import { Button, Flex, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import Note from '../components/common/Note';
import usePostpaidForm from '../hooks/usePostpaidForm';
import { applyStepPath } from '../utils/applicationMeta';
import { LANDING, landingSteps } from '../utils/landingData';

const { Title, Text } = Typography;

const DEFAULT_PAYMENT_DAYS = 20;

const ApplyLanding = () => {
    const navigate = useNavigate();
    const { form, settings, isLoading } = usePostpaidForm();
    const steps = landingSteps(settings?.paymentDays ?? DEFAULT_PAYMENT_DAYS);
    const canApply = Boolean(form);

    return (
        <Flex
            vertical
            align="center"
            gap={16}
            className="mx-auto w-full max-w-[1120px] pb-12 pt-8 text-center sm:pt-16"
        >
            <Title
                level={1}
                className="!mb-0 !text-2xl !font-bold !leading-tight !text-textHeadings sm:!text-4xl sm:!leading-[44px]"
            >
                {LANDING.title}
            </Title>
            <Text className="text-base leading-6 text-textBody">{LANDING.intro}</Text>

            <Flex wrap gap={16} className="mt-8 w-full">
                {steps.map(({ key, Icon, title, description }) => (
                    <Flex
                        key={key}
                        vertical
                        gap={8}
                        className="min-h-[200px] min-w-0 flex-1 basis-[190px] rounded-2xl bg-bgSkin p-4 text-left"
                    >
                        <Text className="text-base font-semibold leading-6 text-textHeadings">
                            {title}
                        </Text>
                        <Text className="text-[13px] leading-5 text-textGreyLight">
                            {description}
                        </Text>
                        <Icon className="mt-auto self-end text-[40px] text-brandColor" />
                    </Flex>
                ))}
            </Flex>

            <Text className="mt-8 max-w-[1040px] text-base leading-[26px] text-textBody">
                {LANDING.closing}
            </Text>
            {!isLoading && !canApply && (
                <Flex className="w-full max-w-[640px] text-left">
                    <Note message={LANDING.notOpen} />
                </Flex>
            )}
            <Text className="mt-8 text-xl font-semibold leading-7 text-textHeadings">
                {LANDING.tagline}
            </Text>
            <Button
                type="primary"
                size="large"
                className="px-6 text-base"
                disabled={isLoading || !canApply}
                onClick={() => navigate(applyStepPath('business'))}
            >
                {LANDING.cta}
            </Button>
            <Text className="text-sm text-textGreyLight">{LANDING.note}</Text>
        </Flex>
    );
};

export default ApplyLanding;
