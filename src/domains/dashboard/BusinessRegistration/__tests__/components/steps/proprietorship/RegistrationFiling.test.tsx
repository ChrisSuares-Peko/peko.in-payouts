import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import RegistrationFiling from '../../../../components/steps/proprietorship/RegistrationFiling';
import { EntityType } from '../../../../types';
import { renderWithFormik } from '../formikHarness';

const { state } = vi.hoisted(() => ({
    state: {
        reducer: {
            auth: { id: 1, role: 'corporate' },
            businessRegistration: { currentApplication: { applicationId: 'APP-42' } },
        },
    },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel(state),
    useAppDispatch: () => vi.fn(),
}));

// The value cell sits next to its label cell in each review row.
const rowValue = (label: string) => screen.getByText(label).nextElementSibling?.textContent;

describe('RegistrationFiling', () => {
    describe('paid-up capital', () => {
        it('falls back to allotted shares × face value when paid-up capital is not entered', () => {
            renderWithFormik(<RegistrationFiling />, {
                entityType: EntityType.PRIVATE_LIMITED,
                faceValuePerShare: '10',
                authorizedCapital: '100000',
                directors: [{ firstName: 'A' }, { firstName: 'B' }],
                shareholding: [{ shares: '600' }, { shares: '400' }],
            });
            expect(rowValue('Paid-up Capital')).toBe('₹10,000');
            expect(rowValue('Authorized Capital')).toBe('₹1,00,000');
            expect(rowValue('Face Value / Share')).toBe('₹10');
        });

        it('ignores excluded (Director-only) rows in the fallback', () => {
            renderWithFormik(<RegistrationFiling />, {
                entityType: EntityType.PRIVATE_LIMITED,
                faceValuePerShare: '10',
                directors: [{ firstName: 'A' }, { firstName: 'B' }],
                shareholding: [{ shares: '600', excluded: true }, { shares: '400' }],
            });
            expect(rowValue('Paid-up Capital')).toBe('₹4,000');
        });

        it('uses the explicitly entered paid-up capital when present', () => {
            renderWithFormik(<RegistrationFiling />, {
                entityType: EntityType.OPC,
                faceValuePerShare: '10',
                paidUpCapital: '25000',
                director: { firstName: 'Solo' },
                shareholding: [{ shares: '10000' }],
            });
            expect(rowValue('Paid-up Capital')).toBe('₹25,000');
        });

        it('shows no Capital section for LLP — Total Contribution instead', () => {
            renderWithFormik(<RegistrationFiling />, {
                entityType: EntityType.LLP,
                totalContribution: '50000',
                directors: [],
            });
            expect(screen.queryByText('Paid-up Capital')).not.toBeInTheDocument();
            expect(rowValue('Total Contribution')).toBe('₹50,000');
        });

        it('shows no Capital section for Partnership', () => {
            renderWithFormik(<RegistrationFiling />, {
                entityType: EntityType.PARTNERSHIP,
                partners: [],
            });
            expect(screen.queryByText('Paid-up Capital')).not.toBeInTheDocument();
            expect(screen.queryByText('Total Contribution')).not.toBeInTheDocument();
        });
    });

    describe('people labels per entity', () => {
        it('Private Limited lists promoters with full names', () => {
            renderWithFormik(<RegistrationFiling />, {
                entityType: EntityType.PRIVATE_LIMITED,
                directors: [
                    { firstName: 'Asha', middleName: 'K', lastName: 'Nair' },
                    { firstName: 'Ravi' },
                ],
            });
            expect(rowValue('Promoter 1')).toBe('Asha K Nair');
            expect(rowValue('Promoter 2')).toBe('Ravi');
        });

        it('LLP lists designated partners', () => {
            renderWithFormik(<RegistrationFiling />, {
                entityType: EntityType.LLP,
                directors: [{ firstName: 'Meera' }, {}],
            });
            expect(rowValue('Designated Partner 1')).toBe('Meera');
            expect(rowValue('Designated Partner 2')).toBe('--');
        });

        it('OPC lists the director and the nominee', () => {
            renderWithFormik(<RegistrationFiling />, {
                entityType: EntityType.OPC,
                director: { firstName: 'Solo', lastName: 'Owner' },
                nominee: { firstName: 'Next', lastName: 'Kin' },
            });
            expect(rowValue('Director')).toBe('Solo Owner');
            expect(rowValue('Nominee')).toBe('Next Kin');
        });

        it('Partnership lists partners under a "Partners" section', () => {
            renderWithFormik(<RegistrationFiling />, {
                entityType: EntityType.PARTNERSHIP,
                partners: [{ firstName: 'P', lastName: 'One' }],
            });
            expect(screen.getByText('Partners')).toBeInTheDocument();
            expect(rowValue('Partner 1')).toBe('P One');
        });

        it('Proprietorship shows the GST authorised person (with salutation) as the proprietor', () => {
            renderWithFormik(<RegistrationFiling />, {
                entityType: EntityType.PROPRIETORSHIP,
                gst: { salutation: 'Mr', authorizedPerson: 'RAVI KUMAR' },
            });
            // "Proprietor" is both the section title and the row label.
            const labels = screen.getAllByText('Proprietor');
            expect(labels.at(-1)?.nextElementSibling?.textContent).toBe('Mr RAVI KUMAR');
        });
    });

    describe('proprietorship basics', () => {
        it('uses the GST applying state and principal place of business instead of incorporation fields', () => {
            renderWithFormik(<RegistrationFiling />, {
                entityType: EntityType.PROPRIETORSHIP,
                stateOfIncorporation: 'Goa',
                gst: { state: 'Kerala', address: '12 MG Road', district: 'Ernakulam', pincode: '682001' },
            });
            expect(rowValue('GST Applying State')).toBe('Kerala');
            expect(rowValue('Principal Place of Business')).toBe('12 MG Road, Ernakulam, 682001');
            expect(screen.queryByText('State of Incorporation')).not.toBeInTheDocument();
            expect(screen.queryByText('Registered Office')).not.toBeInTheDocument();
        });

        it('Partnership labels the state as State of Registration', () => {
            renderWithFormik(<RegistrationFiling />, {
                entityType: EntityType.PARTNERSHIP,
                stateOfIncorporation: 'Goa',
            });
            expect(rowValue('State of Registration')).toBe('Goa');
        });

        it('falls back to "Own registered office" when the user has an office but no address yet', () => {
            renderWithFormik(<RegistrationFiling />, {
                entityType: EntityType.PRIVATE_LIMITED,
                registeredOffice: 'have',
            });
            expect(rowValue('Registered Office')).toBe('Own registered office');
        });
    });

    it('shows the application ID from the store', () => {
        renderWithFormik(<RegistrationFiling />, { entityType: EntityType.OPC });
        expect(rowValue('Application ID')).toBe('APP-42');
    });

    it('stores the filing confirmation in filingConfirmed', async () => {
        const { values } = renderWithFormik(<RegistrationFiling />, {
            entityType: EntityType.OPC,
            filingConfirmed: false,
        });
        fireEvent.click(screen.getByRole('checkbox'));
        await waitFor(() => expect(values().filingConfirmed).toBe(true));
    });
});
