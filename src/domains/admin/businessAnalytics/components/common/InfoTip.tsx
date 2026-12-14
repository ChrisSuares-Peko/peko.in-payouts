import { InfoCircleOutlined } from '@ant-design/icons';
import { Tooltip } from 'antd';

interface InfoTipProps {
    label: string;
    text: string;
}

const InfoTip = ({ label, text }: InfoTipProps) => (
    <Tooltip title={text}>
        <button
            type="button"
            aria-label={`About ${label}`}
            className="inline-flex cursor-help items-center border-0 bg-transparent p-0 text-sm text-textGray"
        >
            <InfoCircleOutlined />
        </button>
    </Tooltip>
);

export default InfoTip;
