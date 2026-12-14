import React from 'react';

import { CheckCircleFilled, CheckOutlined } from '@ant-design/icons';
import {
    Button,
    Card,
    Empty,
    Flex,
    Grid,
    Image,
    Modal,
    Result,
    Skeleton,
    Typography,
    theme,
} from 'antd';

import { useTemplateGallery } from '../../hooks/templateGallery/useTemplateGallery';

// Shown if a thumbnail URL fails to load (inline SVG: no extra request, no broken-image icon).
const THUMBNAIL_FALLBACK = `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="288" height="407"><rect width="100%" height="100%" fill="#F4F4F5"/><text x="50%" y="50%" text-anchor="middle" fill="#A1A1AA" font-family="Arial" font-size="14">Preview unavailable</text></svg>'
)}`;

const TemplateGallery: React.FC = () => {
    const screens = Grid.useBreakpoint();
    const { token } = theme.useToken();
    const isMobile = !screens.sm;
    const {
        templates,
        selectedId,
        setSelectedId,
        isLoading,
        isSaving,
        handleUseTemplate,
        loadError,
        reload,
    } = useTemplateGallery();
    const [previewOpen, setPreviewOpen] = React.useState(false);
    const previewTemplate = templates.find(tpl => tpl.id === selectedId);
    const cardWidth = isMobile ? 'calc(100vw - 32px)' : 288;

    if (isLoading) {
        // Card-shaped skeletons so the page has its final layout while templates load.
        return (
            <Flex vertical gap={24} style={{ padding: isMobile ? 16 : 24 }}>
                <Skeleton active title paragraph={{ rows: 1 }} style={{ maxWidth: 480 }} />
                <Flex gap={16} style={{ overflowX: 'hidden' }} aria-busy="true">
                    {[1, 2, 3, 4].map(i => (
                        <Skeleton.Node
                            key={i}
                            active
                            style={{ width: cardWidth, maxWidth: 288, height: 448 }}
                        >
                            <span />
                        </Skeleton.Node>
                    ))}
                </Flex>
            </Flex>
        );
    }

    if (loadError) {
        return (
            <Flex align="center" justify="center" style={{ width: '100%', minHeight: '60vh' }}>
                <Result
                    status="warning"
                    title="Couldn't load invoice templates"
                    subTitle="Please check your connection and try again."
                    extra={
                        <Button type="primary" danger onClick={reload}>
                            Retry
                        </Button>
                    }
                />
            </Flex>
        );
    }

    if (templates.length === 0) {
        return (
            <Flex align="center" justify="center" style={{ width: '100%', minHeight: '100vh' }}>
                <Empty description="No templates available" />
            </Flex>
        );
    }

    return (
        <Flex vertical gap={24} style={{ padding: isMobile ? 16 : 24 }}>
            <Flex
                vertical={isMobile}
                gap={16}
                align={isMobile ? 'stretch' : 'center'}
                justify="space-between"
            >
                <Flex vertical gap={4} style={{ minWidth: 0 }}>
                    <Typography.Title level={4} style={{ margin: 0 }}>
                        Invoice Templates
                    </Typography.Title>
                    <Typography.Text type="secondary">
                        Choose how your invoices look - changes apply to all future invoices
                    </Typography.Text>
                </Flex>
                <Button
                    type="primary"
                    danger
                    icon={<CheckCircleFilled />}
                    onClick={handleUseTemplate}
                    loading={isSaving}
                    disabled={!selectedId}
                    block={isMobile}
                >
                    Use this template
                </Button>
            </Flex>

            <Typography.Text strong>Choose a template</Typography.Text>

            <Flex gap={16} style={{ overflowX: 'auto', paddingBottom: 8 }}>
                {templates.map(tpl => {
                    const isSelected = selectedId === tpl.id;

                    return (
                        <Card
                            key={tpl.id}
                            hoverable
                            role="button"
                            tabIndex={0}
                            aria-pressed={isSelected}
                            onClick={() => {
                                setSelectedId(tpl.id);
                                setPreviewOpen(true);
                            }}
                            onKeyDown={event => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault();
                                    setSelectedId(tpl.id);
                                    setPreviewOpen(true);
                                }
                            }}
                            styles={{ body: { padding: 0 } }}
                            style={{
                                flex: '0 0 auto',
                                width: cardWidth,
                                maxWidth: 288,
                                overflow: 'hidden',
                                borderWidth: 2,
                                borderColor: isSelected
                                    ? 'var(--cta-color)'
                                    : token.colorBorderSecondary,
                                boxShadow: isSelected ? token.boxShadowSecondary : undefined,
                            }}
                        >
                            <Flex
                                align="center"
                                justify="center"
                                style={{
                                    position: 'relative',
                                    width: '100%',
                                    aspectRatio: '1 / 1.414',
                                    overflow: 'hidden',
                                    background: token.colorFillAlter,
                                }}
                            >
                                {tpl.imageUrl ? (
                                    <Image
                                        src={tpl.imageUrl}
                                        alt={tpl.subject}
                                        preview={false}
                                        draggable={false}
                                        width="100%"
                                        height="100%"
                                        loading="lazy"
                                        // Skeleton while the (large) thumbnail downloads, instead
                                        // of a blank card for several seconds.
                                        placeholder={
                                            <Skeleton.Image
                                                active
                                                style={{ width: '100%', height: '100%' }}
                                            />
                                        }
                                        fallback={THUMBNAIL_FALLBACK}
                                        style={{ display: 'block', objectFit: 'cover' }}
                                    />
                                ) : (
                                    <Typography.Text type="secondary">No preview</Typography.Text>
                                )}
                                <Flex
                                    align="center"
                                    justify="center"
                                    style={{
                                        position: 'absolute',
                                        top: 8,
                                        right: 8,
                                        width: 24,
                                        height: 24,
                                        borderRadius: '50%',
                                        border: `2px solid ${
                                            isSelected ? 'var(--cta-color)' : token.colorBorder
                                        }`,
                                        background: isSelected
                                            ? 'var(--cta-color)'
                                            : token.colorBgContainer,
                                    }}
                                >
                                    {isSelected && (
                                        <CheckOutlined
                                            style={{
                                                color: token.colorTextLightSolid,
                                                fontSize: 12,
                                            }}
                                        />
                                    )}
                                </Flex>
                            </Flex>
                            <Flex
                                align="center"
                                style={{
                                    minHeight: 40,
                                    padding: '8px 12px',
                                    background: isSelected
                                        ? 'var(--brand-surface-color)'
                                        : token.colorBgContainer,
                                }}
                            >
                                <Typography.Text
                                    strong
                                    style={{ color: isSelected ? 'var(--cta-color)' : undefined }}
                                >
                                    {tpl.subject || `Template ${tpl.id}`}
                                </Typography.Text>
                            </Flex>
                        </Card>
                    );
                })}
            </Flex>

            <Modal
                open={previewOpen}
                onCancel={() => setPreviewOpen(false)}
                footer={null}
                centered
                width="auto"
            >
                {previewTemplate?.imageUrl && (
                    <img
                        src={previewTemplate.imageUrl}
                        alt={previewTemplate.subject}
                        style={{ display: 'block', maxWidth: '100%', maxHeight: '85vh' }}
                    />
                )}
            </Modal>
        </Flex>
    );
};

export default TemplateGallery;
