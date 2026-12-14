import { useState } from 'react';

import { QuestionCircleOutlined } from '@ant-design/icons';
import { Button, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import { paths } from '@src/routes/paths';

import { GuideContent } from '../../utils/guide';
import GuideModal from '../common/GuideModal';

const { Text } = Typography;

const HelpStrip = ({ guide }: { guide?: GuideContent }) => {
    const navigate = useNavigate();
    const [guideOpen, setGuideOpen] = useState(false);
    return (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-surfaceGray px-4 py-3">
            <QuestionCircleOutlined className="text-textBody" />
            <Text className="flex-[1_1_280px] text-textHeadings">
                Not sure which ledgers to use? Our team can help your accountant set this up.
            </Text>
            <Button
                type="link"
                danger
                className="px-0"
                onClick={() => navigate(paths.dashboard.needHelp)}
            >
                Book a setup call
            </Button>
            <Button type="link" danger className="px-0" onClick={() => setGuideOpen(true)}>
                Read the guide
            </Button>
            <GuideModal open={guideOpen} content={guide} onClose={() => setGuideOpen(false)} />
        </div>
    );
};

export default HelpStrip;
