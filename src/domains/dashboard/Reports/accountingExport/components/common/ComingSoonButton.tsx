import { ReactNode } from 'react';

import { Button, Tooltip } from 'antd';
import type { ButtonProps } from 'antd';

interface ComingSoonButtonProps extends Omit<ButtonProps, 'disabled'> {
    children: ReactNode;
    tooltip?: string;
}

const ComingSoonButton = ({
    children,
    tooltip = 'Coming soon',
    block,
    className = '',
    ...rest
}: ComingSoonButtonProps) => (
    <Tooltip title={tooltip}>
        <span className={block ? 'block w-full' : 'inline-block'}>
            <Button {...rest} block={block} disabled className={className}>
                {children}
            </Button>
        </span>
    </Tooltip>
);

export default ComingSoonButton;
