import { Flex, Tag, Tooltip } from 'antd';

import { STATUS_COLOR, VENDOR_STAGE_LABELS } from './constants';
import { GSV2AdminApplication } from '../../api/governmentServicesApplicationV2';

// Status plus a failed marker when an IndiaFilings stage failed and hasn't since succeeded.
const ApplicationStatusCell = ({ application }: { application: GSV2AdminApplication }) => {
    const failedStage = application.vendorFailedStage;
    return (
        <Flex vertical gap={4} align="start">
            <Tag color={STATUS_COLOR[application.status]}>{application.status}</Tag>
            {failedStage && (
                <Tooltip title="Open the application to see the vendor error">
                    <Tag color="red">
                        Vendor: {VENDOR_STAGE_LABELS[failedStage] ?? failedStage} failed
                    </Tag>
                </Tooltip>
            )}
        </Flex>
    );
};

export default ApplicationStatusCell;
