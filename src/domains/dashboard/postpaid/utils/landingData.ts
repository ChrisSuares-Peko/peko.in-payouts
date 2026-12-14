import {
    BankOutlined,
    FileTextOutlined,
    FormOutlined,
    SafetyCertificateOutlined,
    ShoppingOutlined,
} from '@ant-design/icons';

const ORDINAL_SUFFIX: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd' };

export const ordinal = (day: number) => {
    const rem100 = day % 100;
    if (rem100 >= 11 && rem100 <= 13) return `${day}th`;
    return `${day}${ORDINAL_SUFFIX[day % 10] ?? 'th'}`;
};

export const LANDING = {
    title: 'Peko Postpaid — Buy Now, Pay Once a Month',
    intro: 'A monthly credit limit for your business payments on Peko — from bills to supplies, settled with one bill a month.',
    closing:
        'Peko Postpaid lets your business pay for eligible services on Peko now and settle everything once a month. See your limit, available credit and every purchase in one place, with a clear record from the first payment to the final bill.',
    tagline: 'Spend now. Pay monthly.',
    cta: 'Apply for Postpaid',
    note: 'Keep your company documents ready before you start.',
    notOpen: 'Postpaid applications are not open yet. Please check back later.',
};

export const landingSteps = (paymentDays: number) => [
    {
        key: 'apply',
        Icon: FormOutlined,
        title: 'Apply Online',
        description:
            'Tell us about your business and upload your KYB documents. Save a draft and finish any time.',
    },
    {
        key: 'limit',
        Icon: SafetyCertificateOutlined,
        title: 'Get Your Limit',
        description:
            'Our team reviews your application and sets a monthly credit limit for your business.',
    },
    {
        key: 'pay',
        Icon: ShoppingOutlined,
        title: 'Pay with Postpaid',
        description:
            'Choose Peko Postpaid at checkout for eligible services. Nothing is charged on the day.',
    },
    {
        key: 'bill',
        Icon: FileTextOutlined,
        title: 'One Monthly Bill',
        description:
            'Every purchase is added to one bill, issued each month on the date you activate, with a statement you can download.',
    },
    {
        key: 'pay-bill',
        Icon: BankOutlined,
        title: `${paymentDays} Days to Pay`,
        description:
            // 'Settle your bill by autopay or by bank transfer, whichever you choose when you sign the agreement. Pay early any time to free up credit.',
            'Settle your bill by bank transfer before the due date. Pay early any time to free up credit.',
    },
];
