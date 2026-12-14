import { useCallback, useEffect } from 'react';

import Pusher from 'pusher-js';

import { notificationListResponse } from '@customtypes/general';
import { VITE_PUSHER_APPKEY } from '@src/config-global';
import { getNotifications, resetNotifications } from '@src/services/notification';
import { resetNotificationCounter, setNotifications } from '@src/slices/userSlice';

import { useAppDispatch, useAppSelector } from './store';

export default function useNotificationApi() {
    const dispatch = useAppDispatch();
    const { role, id, username, subCorporateUsername, token } = useAppSelector(
        state => state.reducer.auth
    );
    const { notifications } = useAppSelector(state => state.reducer.user);
    // The bell is on the corporate header and the ESS (employee, role 'user') header. Both read the
    // same notifications, scoped by the session: GET /:role/:id/others/notification.
    const hasBell = role === 'corporate' || role === 'user';
    const getNotificationData = useCallback(async () => {
        if (hasBell) {
            const data: notificationListResponse | false = await getNotifications({
                userId: id,
                userType: role,
            });
            if (data) {
                dispatch(setNotifications({ notifications: { ...data } }));
            }
        }
    }, [id, role, hasBell, dispatch]);

    useEffect(() => {
        if (notifications === null) {
            getNotificationData();
        }
    }, [getNotificationData, notifications]);

    useEffect(() => {
        // PROTOTYPE-SETUP: never create a Pusher instance without an app key (new Pusher('') threw and
        // blanked the app) or without a real session (the token-less demo user has no channel to join).
        if (!VITE_PUSHER_APPKEY || !token) return undefined;
        const pusher = new Pusher(VITE_PUSHER_APPKEY, { cluster: 'ap2' });
        const subscribedChannel = pusher.subscribe('push-notification');
        subscribedChannel.bind('real-time-notification', (data: any) => {
            const forCorporate =
                role === 'corporate' &&
                (data.body === username ||
                    (subCorporateUsername && data.body === subCorporateUsername) ||
                    data.body === 'ALL');
            // An employee's notifications are addressed to their own login only.
            const forEmployee = role === 'user' && !!username && data.body === username;
            if (forCorporate || forEmployee) {
                getNotificationData();
                // playSound(PinAudio);
            }
        });

        return () => {
            subscribedChannel.unbind_all();
            subscribedChannel.unsubscribe();
        };
    }, [getNotificationData, username, subCorporateUsername, role, token]);

    // const playSound = (src: string) => {
    //     const sound = new Audio(src);
    //     sound.play().catch(error => console.error('Error playing sound:', error));
    // };

    const resetNotificationCount = async () => {
        if (hasBell) {
            const data: notificationListResponse | false = await resetNotifications({
                userId: id,
                userType: role,
            });
            if (data) {
                dispatch(resetNotificationCounter());
            }
        }
    };
    return { resetNotificationCount };
}
