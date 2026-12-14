import { PlayCircleOutlined } from '@ant-design/icons';
import { Collapse, Flex, Modal, Typography } from 'antd';

import { DEMO_VIDEO_URL, GuideContent, REPORTS_GUIDE, toEmbed } from '../../utils/guide';
import { FAQ_CLASS, MODAL_CLASS } from '../../utils/ui';

const { Text, Title } = Typography;

interface GuideModalProps {
    open: boolean;
    onClose: () => void;
    videoUrl?: string;
    content?: GuideContent;
}

const FRAME_CLASS =
    'relative isolate aspect-video w-full transform-gpu overflow-hidden rounded-3xl bg-surfaceGray';
const PLAYER_CLASS =
    'absolute -left-px -top-px block h-[calc(100%+2px)] w-[calc(100%+2px)] max-w-none border-0';

const Video = ({ url }: { url: string }) => {
    const embed = toEmbed(url);
    if (!embed) {
        return (
            <Flex
                vertical
                align="center"
                justify="center"
                gap={6}
                className="h-44 w-full rounded-3xl bg-surfaceGray text-textBody"
            >
                <PlayCircleOutlined className="text-3xl text-textGreyLight" />
                <Text className="text-sm text-textBody">Demo video coming soon</Text>
            </Flex>
        );
    }
    if (embed.kind === 'video') {
        return (
            <div className={FRAME_CLASS}>
                {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
                <video
                    controls
                    controlsList="nodownload noplaybackrate noremoteplayback"
                    disablePictureInPicture
                    preload="metadata"
                    src={embed.src}
                    className={PLAYER_CLASS}
                    onContextMenu={event => event.preventDefault()}
                />
            </div>
        );
    }
    return (
        <div className={FRAME_CLASS}>
            <iframe
                title="Accounting Export demo"
                src={embed.src}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className={PLAYER_CLASS}
            />
        </div>
    );
};

const GuideModal = ({
    open,
    onClose,
    videoUrl = DEMO_VIDEO_URL,
    content = REPORTS_GUIDE,
}: GuideModalProps) => (
    <Modal
        open={open}
        width={640}
        centered
        className={MODAL_CLASS}
        onCancel={onClose}
        styles={{ body: { maxHeight: 'min(68vh, 620px)', overflowY: 'auto', paddingRight: 8 } }}
        footer={null}
        title={
            <Flex vertical gap={2}>
                <Title level={5} className="!mb-0 !text-lg !font-semibold !text-textHeadings">
                    {content.title}
                </Title>
                <Text className="text-sm font-normal text-textBody">{content.subtitle}</Text>
            </Flex>
        }
    >
        <Flex vertical gap={16} className="pt-1">
            <Video url={videoUrl} />
            <Collapse
                ghost
                accordion
                expandIconPosition="end"
                className={FAQ_CLASS}
                items={content.faq.map(faq => ({
                    key: faq.key,
                    label: (
                        <Text className="text-sm font-medium text-textHeadings">
                            {faq.question}
                        </Text>
                    ),
                    children: <Text className="text-sm text-textBody">{faq.answer}</Text>,
                }))}
            />
        </Flex>
    </Modal>
);

export default GuideModal;
