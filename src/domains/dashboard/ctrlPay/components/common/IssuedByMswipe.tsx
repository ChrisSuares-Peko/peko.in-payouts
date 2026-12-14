import { Typography } from 'antd';

import { cn } from '@domains/dashboard/corporateCards/utils/cn';

import mswipeWordmark from '../../assets/mswipe-wordmark.png';

const { Text } = Typography;

const IssuedByMswipe = ({ align = 'center' }: { align?: 'center' | 'end' }) => (
    <div
        className={cn(
            'flex flex-col gap-1',
            align === 'end' ? 'items-end' : 'items-center justify-center pt-2'
        )}
    >
        <Text className="text-xs text-textGreyLight">Issued by</Text>
        <img src={mswipeWordmark} alt="Mswipe" className="h-5 w-auto" />
    </div>
);

export default IssuedByMswipe;
