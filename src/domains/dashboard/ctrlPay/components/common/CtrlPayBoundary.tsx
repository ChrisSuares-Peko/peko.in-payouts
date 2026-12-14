import { ReactNode } from 'react';

import { Flex } from 'antd';
import { ErrorBoundary, FallbackProps } from 'react-error-boundary';

import LoadFailed from './LoadFailed';
import { GENERIC_ERROR_MESSAGE } from '../../utils/constants';

const SectionFallback = ({ resetErrorBoundary }: FallbackProps) => (
    <Flex vertical className="rounded-2xl border border-borderCard bg-white p-5">
        <LoadFailed message={GENERIC_ERROR_MESSAGE} onRetry={resetErrorBoundary} />
    </Flex>
);

interface CtrlPayBoundaryProps {
    children: ReactNode;
    onReset?: () => void;
}

const CtrlPayBoundary = ({ children, onReset }: CtrlPayBoundaryProps) => (
    <ErrorBoundary FallbackComponent={SectionFallback} onReset={onReset}>
        {children}
    </ErrorBoundary>
);

export default CtrlPayBoundary;
