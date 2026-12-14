import { describe, expect, it } from 'vitest';

import reducer, {
    resetLogisticsState,
    setCourierResults,
    setSelectedDeliveryCompany,
    setShipmentType,
    updateDestinationAddress,
    updateItems,
    updateOriginAddress,
    updateSearchDetails,
    updateShipmentDetails,
} from '../../slice/logisticsSlice';

const initial = reducer(undefined, { type: '@@INIT' });

describe('logisticsSlice', () => {
    it('starts as an empty domestic shipment with one blank item', () => {
        expect(initial.shipmentType).toBe('domestic');
        expect(initial.selectedDeliveryCompany).toBeNull();
        expect(initial.courierResults).toEqual([]);
        expect(initial.items).toEqual([{ name: '', price: '', quantity: '' }]);
        expect(initial.shipmentDetails).toMatchObject({ weight: 0, isReturn: false, originPostCode: '' });
    });

    describe('updateShipmentDetails', () => {
        it('merges top-level fields without dropping the others', () => {
            const state = reducer(initial, updateShipmentDetails({ originPostCode: '560001', weight: 2 }));

            expect(state.shipmentDetails).toMatchObject({
                originPostCode: '560001',
                weight: 2,
                destinationPostCode: '',
                length: 0,
            });
        });

        it('deep-merges origin/destination city so a partial update keeps the rest', () => {
            let state = reducer(
                initial,
                updateShipmentDetails({ originCity: { city: 'Bengaluru', state: 'Karnataka' } })
            );
            state = reducer(state, updateShipmentDetails({ originCity: { countryCode: 'IN' } }));

            expect(state.shipmentDetails.originCity).toEqual({
                city: 'Bengaluru',
                state: 'Karnataka',
                countryName: '',
                countryCode: 'IN',
            });
            expect(state.shipmentDetails.destinationCity).toEqual(initial.shipmentDetails.destinationCity);
        });

        it('flags a return shipment with the delivered transaction id', () => {
            const state = reducer(initial, updateShipmentDetails({ isReturn: true, deliveredTxnId: 'TXN9' }));

            expect(state.shipmentDetails.isReturn).toBe(true);
            expect(state.shipmentDetails.deliveredTxnId).toBe('TXN9');
        });
    });

    it('updateSearchDetails deep-merges each side independently', () => {
        let state = reducer(initial, updateSearchDetails({ originCity: { searchtext: 'Ben' } }));
        state = reducer(state, updateSearchDetails({ originCity: { value: 'BLR' } }));

        expect(state.searchDetails.originCity).toEqual({ searchtext: 'Ben', value: 'BLR', options: [] });
        expect(state.searchDetails.destinationCity).toEqual(initial.searchDetails.destinationCity);
    });

    it('setSelectedDeliveryCompany sets and clears the courier', () => {
        const courier = { id: 1, name: 'Bluedart' } as any;
        const selected = reducer(initial, setSelectedDeliveryCompany(courier));

        expect(selected.selectedDeliveryCompany).toBe(courier);
        expect(reducer(selected, setSelectedDeliveryCompany(null)).selectedDeliveryCompany).toBeNull();
    });

    it('updateOriginAddress / updateDestinationAddress merge partial address updates', () => {
        let state = reducer(initial, updateOriginAddress({ senderName: 'Asha', senderAddressId: 7 }));
        state = reducer(state, updateOriginAddress({ senderPhone: '9876543210' }));
        state = reducer(state, updateDestinationAddress({ receiverName: 'Ravi', receiverPhoneCode: '+1' }));

        expect(state.originAddress).toMatchObject({
            senderName: 'Asha',
            senderAddressId: 7,
            senderPhone: '9876543210',
            senderEmail: '',
        });
        expect(state.destinationAddress).toMatchObject({
            receiverName: 'Ravi',
            receiverPhoneCode: '+1',
            receiverAddressId: null,
        });
    });

    it('updateItems replaces the item list', () => {
        const items = [
            { name: 'Books', price: '500', quantity: '2' },
            { name: 'Pens', price: '50', quantity: '10' },
        ];

        expect(reducer(initial, updateItems({ items })).items).toEqual(items);
    });

    it('setShipmentType and setCourierResults store their payloads', () => {
        const couriers = [{ id: 1 }, { id: 2 }] as any;
        const state = reducer(reducer(initial, setShipmentType('international')), setCourierResults(couriers));

        expect(state.shipmentType).toBe('international');
        expect(state.courierResults).toEqual(couriers);
    });

    it('resetLogisticsState restores the initial state', () => {
        let state = reducer(initial, setShipmentType('international'));
        state = reducer(state, updateShipmentDetails({ weight: 5, originCity: { city: 'Pune' } }));
        state = reducer(state, updateOriginAddress({ senderName: 'Asha' }));

        expect(reducer(state, resetLogisticsState())).toEqual(initial);
    });
});
