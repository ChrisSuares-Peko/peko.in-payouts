import { UdyamStateCode } from '../apis/udyam';

type Option = { label: string; value: string };

const sameName = (a?: string, b?: string) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

export const stateOptionsFrom = (states: UdyamStateCode[]): Option[] =>
    states.map((s) => ({ label: `${s.state_code} - ${s.state_name}`, value: s.state_name }));

// Case-insensitive, so a pincode lookup or an older draft ("Tamil Nadu") lands on the list's own name.
export const findUdyamState = (states: UdyamStateCode[], name?: string) => states.find((s) => sameName(s.state_name, name));

export const findUdyamDistrict = (states: UdyamStateCode[], stateName?: string, districtName?: string) =>
    findUdyamState(states, stateName)?.districts.find((d) => sameName(d.district_name, districtName));

export const districtOptionsFor = (states: UdyamStateCode[], stateName?: string): Option[] =>
    (findUdyamState(states, stateName)?.districts ?? []).map((d) => ({ label: `${d.district_code} - ${d.district_name}`, value: d.district_name }));
