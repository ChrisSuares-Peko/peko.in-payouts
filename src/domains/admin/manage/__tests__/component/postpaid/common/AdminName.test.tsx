import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import AdminName, { adminLabel, initialsOf } from '../../../../component/postpaid/common/AdminName';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 2217, username: 'postpaid' } } }),
    useAppDispatch: () => vi.fn(),
}));

describe('AdminName', () => {
    it('shows the username with its initial', () => {
        render(<AdminName username="postpaid2" name="postpaid2" />);
        expect(screen.getByText('postpaid2')).toBeInTheDocument();
        expect(screen.getByText('P')).toBeInTheDocument();
    });

    it('says "You" for the session admin', () => {
        render(<AdminName username="postpaid" name="postpaid" />);
        expect(screen.getByText('You')).toBeInTheDocument();
        expect(screen.queryByText('postpaid')).not.toBeInTheDocument();
    });

    it('shows the username when no name is sent, with a plain avatar for an account number', () => {
        const { container } = render(<AdminName username="100001264" />);
        expect(screen.getByText('100001264')).toBeInTheDocument();
        expect(container.querySelector('.anticon-user')).not.toBeNull();
    });

    it('names scheduled work as the Peko system', () => {
        render(<AdminName username="system" />);
        expect(screen.getByText('Peko system')).toBeInTheDocument();
    });

    it('prints the empty label when there is nobody', () => {
        render(<AdminName username={null} emptyLabel="Not started" />);
        expect(screen.getByText('Not started')).toBeInTheDocument();
    });

    it('can drop the avatar for inline use', () => {
        const { container } = render(<AdminName username="postpaid2" avatar={false} />);
        expect(container.querySelector('.ant-avatar')).toBeNull();
    });
});

describe('helpers', () => {
    it('builds initials from the first two words', () => {
        expect(initialsOf('priya nair')).toBe('PN');
        expect(initialsOf('Priya')).toBe('P');
        expect(initialsOf('  A B C ')).toBe('AB');
    });

    it('resolves the label in order: nobody, you, the system, name, username', () => {
        expect(adminLabel(null, 'X', 'postpaid')).toBeNull();
        expect(adminLabel('postpaid', null, 'postpaid')).toBe('You');
        expect(adminLabel('system', 'Peko system', 'postpaid')).toBe('Peko system');
        expect(adminLabel('postpaid2', 'postpaid2', 'postpaid')).toBe('postpaid2');
        expect(adminLabel('postpaid2', '  ', 'postpaid')).toBe('postpaid2');
        expect(adminLabel('postpaid2', undefined, '')).toBe('postpaid2');
    });
});
