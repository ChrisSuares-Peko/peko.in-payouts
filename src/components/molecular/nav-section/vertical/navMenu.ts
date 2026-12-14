import { ReactNode, useEffect, useMemo, useState } from 'react';

export interface NavMenuSource {
    key: string;
    label?: ReactNode;
    icon?: ReactNode;
    stringLabel?: string;
    children?: NavMenuSource[];
}

type NavMenuLeaf = {
    key: string;
    label?: ReactNode;
    icon?: ReactNode;
    disabled: boolean;
};

type NavMenuParent = NavMenuLeaf & {
    children: NavMenuItem[];
};

export type NavMenuItem = NavMenuLeaf | NavMenuParent;

const OPEN_KEY_SEPARATOR = '|';

const childrenOf = (item: NavMenuItem) => ('children' in item ? item.children : []);

export const transformNavData = (navData: NavMenuSource[]): NavMenuItem[] =>
    (navData ?? []).map(({ stringLabel, children, ...item }) => {
        const leaf: NavMenuLeaf = {
            ...item,
            key: item.key || Math.random().toString(36).substring(2, 11),
            disabled: item.key === '',
        };
        return children?.length ? { ...leaf, children: transformNavData(children) } : leaf;
    });

const flattenNavItems = (items: NavMenuItem[]): NavMenuItem[] =>
    items.flatMap(item => [item, ...flattenNavItems(childrenOf(item))]);

const isOnRoute = (key: string, pathname: string) =>
    Boolean(key) && (pathname === key || pathname.startsWith(`${key}/`));

export const findActiveNavKey = (items: NavMenuItem[], pathname: string) =>
    flattenNavItems(items)
        .filter(item => isOnRoute(item.key, pathname))
        .sort((a, b) => b.key.length - a.key.length)[0]?.key ?? `/${pathname.split('/')[1]}`;

export const findRouteOpenKeys = (items: NavMenuItem[], pathname: string) =>
    flattenNavItems(items)
        .filter(item => childrenOf(item).length > 0 && isOnRoute(item.key, pathname))
        .map(item => item.key);

export const useNavMenuOpenKeys = (items: NavMenuItem[], pathname: string) => {
    const routeOpenKey = useMemo(
        () => findRouteOpenKeys(items, pathname).join(OPEN_KEY_SEPARATOR),
        [items, pathname]
    );
    const [openKeys, setOpenKeys] = useState<string[]>(() =>
        routeOpenKey ? routeOpenKey.split(OPEN_KEY_SEPARATOR) : []
    );

    useEffect(() => {
        if (!routeOpenKey) return;
        const required = routeOpenKey.split(OPEN_KEY_SEPARATOR);
        setOpenKeys(keys => {
            const missing = required.filter(key => !keys.includes(key));
            return missing.length ? [...keys, ...missing] : keys;
        });
    }, [routeOpenKey]);

    return { openKeys, setOpenKeys };
};
