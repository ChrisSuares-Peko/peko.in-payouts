import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useField } from 'formik';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppDispatch } from '@src/hooks/store';

import * as teamApi from '../../api/teamApi';
import UsersTab from '../../components/users/UsersTab';
import { expensePolicy, teamMember } from '../fixtures';

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(),
    useAppSelector: vi.fn(),
}));
vi.mock('../../api/teamApi', () => ({
    fetchPolicies: vi.fn(),
    createPolicy: vi.fn(),
    updatePolicy: vi.fn(),
    setPolicyActive: vi.fn(),
    fetchMembers: vi.fn(),
    inviteMember: vi.fn(),
    updateMember: vi.fn(),
    setMemberBlocked: vi.fn(),
    cancelInvite: vi.fn(),
    resendInvite: vi.fn(),
    removeMember: vi.fn(),
}));
vi.mock('@components/atomic/inputs/SelectInput', () => ({
    default: (props: FormikSelectProps) => <FormikSelect {...props} />,
}));

interface FormikSelectProps {
    name: string;
    label: string;
    options: { label: string; value: string | number }[];
}

const FormikSelect = ({ name, label, options }: FormikSelectProps) => {
    const [field, , helpers] = useField(name);
    return (
        <label htmlFor={name}>
            {label}
            <select
                id={name}
                value={field.value ?? ''}
                onChange={event => {
                    const option = options.find(
                        candidate => String(candidate.value) === event.target.value
                    );
                    helpers.setValue(option?.value);
                }}
            >
                <option value="">Select</option>
                {options.map(option => (
                    <option key={String(option.value)} value={String(option.value)}>
                        {option.label}
                    </option>
                ))}
            </select>
        </label>
    );
};

const team = vi.mocked(teamApi);
const dispatch = vi.fn();

const travel = expensePolicy({
    id: 'EXP-POL-00002',
    name: 'TRAVEL',
    perTransactionLimit: 10000,
    monthlyLimit: 100000,
    memberEmails: [],
    memberCount: 0,
});

const members = [
    teamMember(),
    teamMember({
        id: 'row-2',
        email: 'raj@vantalogistics.in',
        name: 'RAJ',
        status: 'Blocked',
        vpa: 'raj@ctrlpay',
    }),
    teamMember({
        id: 'row-3',
        email: 'john.doe@vantalogistics.in',
        name: 'JOHN DOE',
        accepted: false,
        status: 'Invited',
        vpa: null,
        inviteExpiresAt: '2026-11-09T04:30:00.000Z',
    }),
];

const toasts = () =>
    dispatch.mock.calls.map(([action]) => action?.payload?.description).filter(Boolean);

const typeInto = (placeholder: string, value: string, index = 0) => {
    const input = screen.getAllByPlaceholderText(placeholder)[index];
    fireEvent.change(input, { target: { value } });
    fireEvent.blur(input);
};

beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1920 });
    (useAppDispatch as unknown as Mock).mockReturnValue(dispatch);
    team.fetchMembers.mockResolvedValue(members);
    team.fetchPolicies.mockResolvedValue([
        expensePolicy(),
        travel,
        expensePolicy({ id: 'EXP-POL-00003', name: 'EVENTS', draft: true, active: false }),
    ]);
});

describe('CTRLPay Users tab', () => {
    it('shows the wallet users with the limits their policy sets', async () => {
        render(<UsersTab />);

        expect(await screen.findByText('JANE SMITH')).toBeInTheDocument();
        const row = screen.getByText('JANE SMITH').closest('tr') as HTMLElement;
        expect(within(row).getByText('STANDARD POLICY')).toBeInTheDocument();
        expect(within(row).getByText('₹5,000.00')).toBeInTheDocument();
        expect(within(row).getByText('₹50,000.00')).toBeInTheDocument();
        expect(within(row).getByText('jane.smith@ctrlpay')).toBeInTheDocument();
        expect(screen.getByText('RAJ')).toBeInTheDocument();
        expect(screen.queryByText('JOHN DOE')).not.toBeInTheDocument();
        expect(screen.getByText('3 of 20 in use')).toBeInTheDocument();
        expect(screen.getByText('1 invite pending')).toBeInTheDocument();
    });

    it('lists pending invites on their own tab, with when they lapse', async () => {
        render(<UsersTab />);

        fireEvent.click(await screen.findByRole('tab', { name: 'Invitees' }));

        const row = (await screen.findByText('JOHN DOE')).closest('tr') as HTMLElement;
        expect(within(row).getByText('Invited')).toBeInTheDocument();
        expect(within(row).getByText('09 Nov 2026')).toBeInTheDocument();
        expect(screen.queryByText('JANE SMITH')).not.toBeInTheDocument();
    });

    it('invites a user onto an active policy only', async () => {
        team.inviteMember.mockResolvedValue({ invited: true });
        render(<UsersTab />);

        fireEvent.click(await screen.findByRole('button', { name: /Invite user/ }));
        const policySelect = await screen.findByLabelText('Expense policy');
        expect(
            within(policySelect)
                .getAllByRole('option')
                .map(option => option.textContent)
        ).toEqual(['Select', 'STANDARD POLICY', 'TRAVEL']);

        typeInto('Enter the full name', 'Meera Iyer');
        typeInto('name@company.com', 'Meera.Iyer@vantalogistics.in');
        typeInto('10-digit mobile number', '9820012345');
        fireEvent.change(policySelect, { target: { value: 'EXP-POL-00002' } });

        expect(await screen.findByText('What TRAVEL allows')).toBeInTheDocument();
        const send = screen.getByRole('button', { name: 'Send invite' });
        await waitFor(() => expect(send).toBeEnabled());
        fireEvent.click(send);

        await waitFor(() =>
            expect(team.inviteMember).toHaveBeenCalledWith({
                name: 'Meera Iyer',
                email: 'meera.iyer@vantalogistics.in',
                mobile: '9820012345',
                policyId: 'EXP-POL-00002',
                expiresInDays: 7,
            })
        );
        await waitFor(() => expect(team.fetchMembers).toHaveBeenCalledTimes(2));
        expect(toasts()).toContain('Invite sent to Meera Iyer');
    });

    it('holds back invites until a policy can be given to users', async () => {
        team.fetchPolicies.mockResolvedValue([
            expensePolicy({ draft: true, active: false, memberCount: 0 }),
        ]);
        render(<UsersTab />);

        await screen.findByText('JANE SMITH');
        await waitFor(() =>
            expect(screen.getByRole('button', { name: /Invite user/ })).toBeDisabled()
        );
    });

    it('blocks an active user after confirming', async () => {
        team.setMemberBlocked.mockResolvedValue({ blocked: true });
        render(<UsersTab />);

        fireEvent.click(await screen.findByRole('button', { name: 'Block: JANE SMITH' }));
        expect(await screen.findByText('Block JANE SMITH?')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Block user' }));

        await waitFor(() =>
            expect(team.setMemberBlocked).toHaveBeenCalledWith('jane.smith@vantalogistics.in', true)
        );
        expect(toasts()).toContain('JANE SMITH is blocked');
    });

    it('offers removal only once a user is blocked', async () => {
        team.removeMember.mockResolvedValue({ removed: true });
        render(<UsersTab />);

        await screen.findByText('JANE SMITH');
        expect(
            screen.queryByRole('button', { name: 'Remove from wallet: JANE SMITH' })
        ).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Unblock: RAJ' })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Remove from wallet: RAJ' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Remove user' }));

        await waitFor(() =>
            expect(team.removeMember).toHaveBeenCalledWith('raj@vantalogistics.in')
        );
    });

    it('withdraws a pending invite', async () => {
        team.cancelInvite.mockResolvedValue({ cancelled: true });
        render(<UsersTab />);

        fireEvent.click(await screen.findByRole('tab', { name: 'Invitees' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Withdraw invite: JOHN DOE' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Withdraw invite' }));

        await waitFor(() =>
            expect(team.cancelInvite).toHaveBeenCalledWith('john.doe@vantalogistics.in')
        );
    });

    it('resends a pending invite after confirming, and refreshes the list', async () => {
        team.resendInvite.mockResolvedValue({ resent: true });
        render(<UsersTab />);

        fireEvent.click(await screen.findByRole('tab', { name: 'Invitees' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Resend invite: JOHN DOE' }));
        expect(
            await screen.findByText(
                'They get a new invitation email, open for 7 days. The link in the earlier email stops working.'
            )
        ).toBeInTheDocument();
        expect(team.resendInvite).not.toHaveBeenCalled();

        const fetchesBefore = team.fetchMembers.mock.calls.length;
        fireEvent.click(await screen.findByRole('button', { name: 'Resend invite' }));

        await waitFor(() =>
            expect(team.resendInvite).toHaveBeenCalledWith('john.doe@vantalogistics.in')
        );
        await waitFor(() => expect(toasts()).toContain('Invite resent to JOHN DOE successfully.'));
        await waitFor(() =>
            expect(team.fetchMembers.mock.calls.length).toBeGreaterThan(fetchesBefore)
        );
    });

    it('offers a resend on invited and expired invites only', async () => {
        team.fetchMembers.mockResolvedValue([
            ...members,
            teamMember({
                id: 'row-4',
                email: 'late@vantalogistics.in',
                name: 'LATE',
                accepted: false,
                status: 'Expired',
                vpa: null,
                inviteExpiresAt: '2026-10-01T04:30:00.000Z',
            }),
            teamMember({
                id: 'row-5',
                email: 'held@vantalogistics.in',
                name: 'HELD',
                accepted: false,
                status: 'Blocked',
                vpa: null,
            }),
        ]);
        render(<UsersTab />);

        fireEvent.click(await screen.findByRole('tab', { name: 'Invitees' }));

        expect(
            await screen.findByRole('button', { name: 'Resend invite: JOHN DOE' })
        ).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Resend invite: LATE' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Withdraw invite: HELD' })).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'Resend invite: HELD' })
        ).not.toBeInTheDocument();
    });

    it('moves a user to another policy, sending only that change', async () => {
        team.updateMember.mockResolvedValue({ updated: true });
        render(<UsersTab />);

        fireEvent.click(await screen.findByRole('button', { name: 'Edit user: JANE SMITH' }));
        const policySelect = await screen.findByLabelText('Expense policy');
        const save = screen.getByRole('button', { name: 'Save changes' });
        expect(save).toBeDisabled();

        fireEvent.change(policySelect, { target: { value: 'EXP-POL-00002' } });
        await waitFor(() => expect(save).toBeEnabled());
        fireEvent.click(save);

        await waitFor(() =>
            expect(team.updateMember).toHaveBeenCalledWith({
                email: 'jane.smith@vantalogistics.in',
                policyId: 'EXP-POL-00002',
            })
        );
    });

    it('filters users by search', async () => {
        render(<UsersTab />);

        await screen.findByText('JANE SMITH');
        fireEvent.change(screen.getByPlaceholderText('Name, email, mobile or policy'), {
            target: { value: 'raj@' },
        });

        expect(screen.queryByText('JANE SMITH')).not.toBeInTheDocument();
        expect(screen.getByText('RAJ')).toBeInTheDocument();
    });

    it('offers a retry when the users cannot be loaded', async () => {
        team.fetchMembers.mockRejectedValueOnce(new Error('down'));
        render(<UsersTab />);

        expect(await screen.findByText('We could not load your users.')).toBeInTheDocument();
        team.fetchMembers.mockResolvedValue(members);
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

        expect(await screen.findByText('JANE SMITH')).toBeInTheDocument();
    });
});

describe('CTRLPay expense policies', () => {
    const openPolicies = async () => {
        render(<UsersTab />);
        fireEvent.click(await screen.findByRole('tab', { name: 'Expense policies' }));
    };

    it('lists every policy with its state, and only lets an unused one be deactivated', async () => {
        await openPolicies();

        const standard = (await screen.findByText('STANDARD POLICY')).closest('tr') as HTMLElement;
        expect(within(standard).getByText('Active')).toBeInTheDocument();
        expect(within(standard).getByText('1 user')).toBeInTheDocument();
        expect(
            within(standard).getByRole('button', { name: 'Deactivate policy: STANDARD POLICY' })
        ).toBeDisabled();

        const travelRow = screen.getByText('TRAVEL').closest('tr') as HTMLElement;
        expect(
            within(travelRow).getByRole('button', { name: 'Deactivate policy: TRAVEL' })
        ).toBeEnabled();

        const events = screen.getByText('EVENTS').closest('tr') as HTMLElement;
        expect(within(events).getByText('Draft')).toBeInTheDocument();
        expect(within(events).queryByRole('button', { name: /activate/i })).not.toBeInTheDocument();
    });

    it('deactivates an unused policy after confirming', async () => {
        team.setPolicyActive.mockResolvedValue({ id: 'EXP-POL-00002', active: false });
        await openPolicies();

        fireEvent.click(await screen.findByRole('button', { name: 'Deactivate policy: TRAVEL' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Deactivate' }));

        await waitFor(() =>
            expect(team.setPolicyActive).toHaveBeenCalledWith('EXP-POL-00002', false)
        );
    });

    it('creates a submitted policy and says when the organisation must approve it', async () => {
        team.createPolicy.mockResolvedValue({
            id: 'EXP-POL-00009',
            draft: true,
            awaitingOrganisation: true,
        });
        await openPolicies();

        fireEvent.click(screen.getByRole('button', { name: /New policy/ }));
        typeInto('e.g. Field staff', 'Field staff');
        typeInto('e.g. 5000', '2500');
        typeInto('e.g. 50000', '20000');
        typeInto('Leave blank for never', '500');

        const submit = screen.getByRole('button', { name: 'Save and submit' });
        await waitFor(() => expect(submit).toBeEnabled());
        fireEvent.click(submit);

        await waitFor(() =>
            expect(team.createPolicy).toHaveBeenCalledWith({
                name: 'Field staff',
                description: '',
                perTransactionLimit: 2500,
                monthlyLimit: 20000,
                noteAbove: 500,
                receiptAbove: 0,
                autoApproveBelow: 0,
                submit: true,
            })
        );
        await waitFor(() =>
            expect(toasts()).toContain(
                'Field staff is saved as a draft. Your organisation has to approve it before it can be used.'
            )
        );
    });

    it('keeps the per transaction limit within the monthly one', async () => {
        await openPolicies();

        fireEvent.click(screen.getByRole('button', { name: /New policy/ }));
        typeInto('e.g. Field staff', 'Field staff');
        typeInto('e.g. 50000', '2000');
        typeInto('e.g. 5000', '2500');

        expect(
            await screen.findByText('Per transaction limit cannot exceed the monthly limit')
        ).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save and submit' })).toBeDisabled();
    });

    it('submits a draft with only the changed limit', async () => {
        team.updatePolicy.mockResolvedValue({
            id: 'EXP-POL-00003',
            draft: false,
            awaitingOrganisation: false,
        });
        await openPolicies();

        fireEvent.click(await screen.findByRole('button', { name: 'Edit policy: EVENTS' }));
        typeInto('e.g. 50000', '60000');
        const submit = screen.getByRole('button', { name: 'Save and submit' });
        await waitFor(() => expect(submit).toBeEnabled());
        fireEvent.click(submit);

        await waitFor(() =>
            expect(team.updatePolicy).toHaveBeenCalledWith('EXP-POL-00003', {
                monthlyLimit: 60000,
                submit: true,
            })
        );
        expect(toasts()).toContain('EVENTS is ready to give to users');
    });
});

describe('CTRLPay Users tab pages', () => {
    const numbered = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

    const walletUser = (n: number) =>
        teamMember({
            id: `row-wallet-${n}`,
            email: `user${n}@vantalogistics.in`,
            name: `USER ${n}`,
            vpa: `user${n}@ctrlpay`,
        });

    const invitee = (n: number) =>
        teamMember({
            id: `row-invite-${n}`,
            email: `invitee${n}@vantalogistics.in`,
            name: `INVITEE ${n}`,
            accepted: false,
            status: 'Invited',
            vpa: null,
            inviteExpiresAt: '2026-11-20T04:30:00.000Z',
        });

    it('shows ten wallet users a page', async () => {
        team.fetchMembers.mockResolvedValue(numbered(12).map(walletUser));
        render(<UsersTab />);

        expect(await screen.findByText('USER 10')).toBeInTheDocument();
        expect(screen.queryByText('USER 11')).not.toBeInTheDocument();

        fireEvent.click(screen.getByTitle('2'));

        expect(await screen.findByText('USER 12')).toBeInTheDocument();
        expect(screen.queryByText('USER 1')).not.toBeInTheDocument();
    });

    it('shows the pager even when everyone fits on one page', async () => {
        render(<UsersTab />);

        await screen.findByText('JANE SMITH');
        expect(screen.getByTitle('1')).toBeInTheDocument();
        expect(screen.queryByTitle('2')).not.toBeInTheDocument();
    });

    it('goes back to the first page when the search changes', async () => {
        team.fetchMembers.mockResolvedValue(numbered(12).map(walletUser));
        render(<UsersTab />);

        await screen.findByText('USER 1');
        fireEvent.click(screen.getByTitle('2'));
        await screen.findByText('USER 12');

        fireEvent.change(screen.getByPlaceholderText('Name, email, mobile or policy'), {
            target: { value: 'vantalogistics' },
        });

        expect(await screen.findByText('USER 1')).toBeInTheDocument();
        expect(screen.queryByText('USER 12')).not.toBeInTheDocument();
    });

    it('starts each list on its first page', async () => {
        team.fetchMembers.mockResolvedValue([
            ...numbered(12).map(walletUser),
            ...numbered(12).map(invitee),
        ]);
        render(<UsersTab />);

        await screen.findByText('USER 1');
        fireEvent.click(screen.getByTitle('2'));
        await screen.findByText('USER 12');

        fireEvent.click(screen.getByRole('tab', { name: 'Invitees' }));

        expect(await screen.findByText('INVITEE 1')).toBeInTheDocument();
        expect(screen.queryByText('INVITEE 11')).not.toBeInTheDocument();
    });

    it('steps back a page when the last row on the last page is withdrawn, and stays there', async () => {
        const invitees = numbered(11).map(invitee);
        team.fetchMembers.mockResolvedValue(invitees);
        team.cancelInvite.mockResolvedValue({ cancelled: true });
        render(<UsersTab />);

        fireEvent.click(await screen.findByRole('tab', { name: 'Invitees' }));
        await screen.findByText('INVITEE 1');
        fireEvent.click(screen.getByTitle('2'));
        fireEvent.click(await screen.findByRole('button', { name: 'Withdraw invite: INVITEE 11' }));
        team.fetchMembers.mockResolvedValue(invitees.slice(0, 10));
        fireEvent.click(await screen.findByRole('button', { name: 'Withdraw invite' }));

        await waitFor(() =>
            expect(team.cancelInvite).toHaveBeenCalledWith('invitee11@vantalogistics.in')
        );
        expect(await screen.findByText('INVITEE 1')).toBeInTheDocument();
        expect(screen.queryByText('No pending invites')).not.toBeInTheDocument();
        expect(screen.queryByTitle('2')).not.toBeInTheDocument();

        team.resendInvite.mockResolvedValue({ resent: true });
        team.fetchMembers.mockResolvedValue(invitees);
        fireEvent.click(screen.getByRole('button', { name: 'Resend invite: INVITEE 1' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Resend invite' }));

        expect(await screen.findByTitle('2')).toBeInTheDocument();
        expect(screen.getByText('INVITEE 1')).toBeInTheDocument();
        expect(screen.queryByText('INVITEE 11')).not.toBeInTheDocument();
    });

    it('shows ten expense policies a page', async () => {
        team.fetchPolicies.mockResolvedValue(
            numbered(12).map(n =>
                expensePolicy({
                    id: `POL-${n}`,
                    name: `POLICY ${n}`,
                    memberEmails: [],
                    memberCount: 0,
                })
            )
        );
        render(<UsersTab />);

        fireEvent.click(await screen.findByRole('tab', { name: 'Expense policies' }));
        expect(await screen.findByText('POLICY 10')).toBeInTheDocument();
        expect(screen.queryByText('POLICY 11')).not.toBeInTheDocument();

        fireEvent.click(screen.getByTitle('2'));

        expect(await screen.findByText('POLICY 12')).toBeInTheDocument();
        expect(screen.queryByText('POLICY 1')).not.toBeInTheDocument();
    });
});
