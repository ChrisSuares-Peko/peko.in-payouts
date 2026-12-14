import { AttendanceBulkRow } from '../../../api/dashBoardIndex';
import {
    useAttendanceBulkTemplate,
    useAttendanceBulkUpload,
} from '../../../hooks/leavesAndAttendanceHooks/useAttendanceBulkUpload';
import PayrollBulkUploadModal from '../../modals/PayrollBulkUploadModal';

type AttendanceBulkUploadModalProps = {
    open: boolean;
    handleCancel: () => void;
    onUploaded: (rows: AttendanceBulkRow[]) => void;
};

// The shared Payroll Bulk Upload popup, wired to the attendance template and upload.
const AttendanceBulkUploadModal = ({
    open,
    handleCancel,
    onUploaded,
}: AttendanceBulkUploadModalProps) => {
    const { downloadTemplate, isLoading: templateLoading } = useAttendanceBulkTemplate();
    const { uploadFile, isLoading } = useAttendanceBulkUpload();

    return (
        <PayrollBulkUploadModal
            open={open}
            handleCancel={handleCancel}
            onUpload={async file => {
                const rows = await uploadFile(file);
                if (rows) onUploaded(rows);
            }}
            onDownloadTemplate={downloadTemplate}
            isUploading={isLoading}
            isTemplateLoading={templateLoading}
        />
    );
};

export default AttendanceBulkUploadModal;
