import { Flex, Modal, Typography } from 'antd';

import { ProviderOrganization } from '../../types';
import { MODAL_CLASS } from '../../utils/ui';
import OrgPicker from '../common/OrgPicker';

const { Text, Title } = Typography;

interface OrgSelectModalProps {
    open: boolean;
    providerName: string;
    organizations: ProviderOrganization[];
    isLoading: boolean;
    confirming: boolean;
    onCancel: () => void;
    onConfirm: (organizationId: string) => void;
    onReconnect?: () => void;
    onDisconnect?: () => void;
}

const OrgSelectModal = ({
    open,
    providerName,
    organizations,
    isLoading,
    confirming,
    onCancel,
    onConfirm,
    onReconnect,
    onDisconnect,
}: OrgSelectModalProps) => (
    <Modal
        open={open}
        width={640}
        centered
        className={MODAL_CLASS}
        footer={null}
        onCancel={onCancel}
        destroyOnClose
        title={
            <Flex vertical gap={2}>
                <Title level={5} className="!mb-0 !text-lg !font-semibold !text-textHeadings">
                    Choose your {providerName} organisation
                </Title>
                <Text className="text-sm font-normal text-textBody">
                    One organisation per connection. Mappings and history are kept for each.
                </Text>
            </Flex>
        }
    >
        <div className="pt-1">
            <OrgPicker
                providerName={providerName}
                organizations={organizations}
                isLoading={isLoading}
                confirming={confirming}
                onConfirm={onConfirm}
                onCancel={onCancel}
                onReconnect={onReconnect}
                onDisconnect={onDisconnect}
            />
        </div>
    </Modal>
);

export default OrgSelectModal;
