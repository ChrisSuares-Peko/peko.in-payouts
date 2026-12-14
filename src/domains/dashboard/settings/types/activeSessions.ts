export interface ActiveSession {
    id: string;
    isCurrent: boolean;
    device: string;
    browser: string | null;
    os: string | null;
    ip: string | null;
    method: string | null;
    loginAt: string | null;
    lastRefreshedAt: string | null;
    userType: 'owner' | 'subUser';
    userName: string | null;
}
