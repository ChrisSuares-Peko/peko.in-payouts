import React from 'react';

import ActiveSessions from './ActiveSessions';
import SecurityInfo from './SecurityInfo';

type Props = {};

const Security = (props: Props) => (
    <>
        <SecurityInfo />
        <ActiveSessions />
    </>
);

export default Security;
