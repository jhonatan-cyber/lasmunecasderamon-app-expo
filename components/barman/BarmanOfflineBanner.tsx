import React from 'react';

import { OfflineStatusBanner } from '@/components/offline/OfflineStatusBanner';

export const BarmanOfflineBanner: React.FC = () => (
    <OfflineStatusBanner pendientesHref={'/(app)/barman/pendientes' as never} />
);
