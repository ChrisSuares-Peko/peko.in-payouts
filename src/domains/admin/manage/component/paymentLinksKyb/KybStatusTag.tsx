import { Tag } from 'antd';

import { kybStatusMeta } from './statusMeta';

const KybStatusTag = ({ status }: { status: string }) => {
    const meta = kybStatusMeta(status);
    return (
        <Tag
            bordered={false}
            className="!m-0 !rounded-full px-3 py-0.5 text-xs font-medium"
            style={{ color: meta.color, backgroundColor: meta.bg }}
        >
            {meta.label}
        </Tag>
    );
};

export default KybStatusTag;
