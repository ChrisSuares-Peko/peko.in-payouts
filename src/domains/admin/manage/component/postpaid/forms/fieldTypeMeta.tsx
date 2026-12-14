import { ReactNode } from 'react';

import {
    AlignLeftOutlined,
    CalendarOutlined,
    CheckCircleOutlined,
    CheckSquareOutlined,
    DownSquareOutlined,
    FieldNumberOutlined,
    FileProtectOutlined,
    FontSizeOutlined,
    MailOutlined,
    PhoneOutlined,
    ProfileOutlined,
    RocketOutlined,
    SafetyCertificateOutlined,
    UnorderedListOutlined,
    WalletOutlined,
} from '@ant-design/icons';

import { FormFieldType } from '@components/molecular/postpaidForm/types';
import type { StatusTone } from '@components/molecular/statusTag';

import { FormSection } from './statusMeta';

export const FIELD_TYPE_META: Record<FormFieldType, { icon: ReactNode; tone: StatusTone }> = {
    text: { icon: <FontSizeOutlined />, tone: 'info' },
    textarea: { icon: <AlignLeftOutlined />, tone: 'info' },
    email: { icon: <MailOutlined />, tone: 'info' },
    phone: { icon: <PhoneOutlined />, tone: 'info' },
    select: { icon: <DownSquareOutlined />, tone: 'success' },
    radio: { icon: <CheckCircleOutlined />, tone: 'success' },
    checkboxGroup: { icon: <CheckSquareOutlined />, tone: 'success' },
    amount: { icon: <WalletOutlined />, tone: 'warning' },
    number: { icon: <FieldNumberOutlined />, tone: 'warning' },
    date: { icon: <CalendarOutlined />, tone: 'neutral' },
    consent: { icon: <SafetyCertificateOutlined />, tone: 'neutral' },
};

export const FORM_SECTION_ICONS: Record<FormSection, ReactNode> = {
    questions: <UnorderedListOutlined />,
    documents: <FileProtectOutlined />,
    review: <ProfileOutlined />,
    publish: <RocketOutlined />,
};

export const STEP_TONE: Record<string, StatusTone> = {
    business: 'info',
    documents: 'warning',
    signatory: 'success',
};
