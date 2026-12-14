import type { ModalProps } from 'antd';

export const MODAL_BODY_MAX_HEIGHT = 'calc(100vh - 220px)';

export const MODAL_BODY_STYLES: NonNullable<ModalProps['styles']> = {
    body: { maxHeight: MODAL_BODY_MAX_HEIGHT, overflowY: 'auto', overflowX: 'hidden' },
};
