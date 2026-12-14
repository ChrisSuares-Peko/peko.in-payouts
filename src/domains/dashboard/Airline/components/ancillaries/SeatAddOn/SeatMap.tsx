import { useMemo, type FC } from 'react';

import { Flex, Tooltip, Typography, theme } from 'antd';

import fuselage from '@src/domains/dashboard/Airline/assets/icons/seatmap/fuselage.svg';
import seatBackFree from '@src/domains/dashboard/Airline/assets/icons/seatmap/seat-back-free.svg';
import seatBackSelected from '@src/domains/dashboard/Airline/assets/icons/seatmap/seat-back-selected.svg';
import seatBackTier1 from '@src/domains/dashboard/Airline/assets/icons/seatmap/seat-back-tier1.svg';
import seatBackTier2 from '@src/domains/dashboard/Airline/assets/icons/seatmap/seat-back-tier2.svg';
import seatBackUnavailable from '@src/domains/dashboard/Airline/assets/icons/seatmap/seat-back-unavailable.svg';
import seatUser from '@src/domains/dashboard/Airline/assets/icons/seatmap/seat-user.svg';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import { RowSeats } from '../../../types/ancilaryType';
import { SeatDynamic } from '../../../types/slices';

interface SeatMapProps {
    index: number;
    deck: RowSeats[];
    passenger: any;
    setSelectedSeat: (value: any) => void;
    takenSeats: SeatDynamic[];
}

type SeatState = 'free' | 'tier1' | 'tier2' | 'selected' | 'unavailable';

const SEAT_STYLES: Record<SeatState, { tile: string; back: string }> = {
    free: { tile: 'bg-[#ecfdf5] border border-solid border-[#d5f3db]', back: seatBackFree },
    tier1: { tile: 'bg-[#fffbeb] border border-solid border-[#f3eed9]', back: seatBackTier1 },
    tier2: { tile: 'bg-[#fef2f2] border border-solid border-[#fee9e9]', back: seatBackTier2 },
    selected: { tile: '', back: seatBackSelected },
    unavailable: { tile: 'bg-[#ebedef]', back: seatBackUnavailable },
};

// Fuselage artwork is 1205 x 309; the seat grid sits at these offsets inside it
const FUSELAGE = { width: 1205, height: 309, gridLeft: 145, gridRight: 184, gridTop: 57 };
const SEAT_WIDTH = 26; // tile + gap + seat-back
const SEAT_HEIGHT = 28;
const SEAT_GAP = 10; // horizontal space between seats
const SEAT_PITCH = SEAT_WIDTH + SEAT_GAP;
const EXIT_LABEL_WIDTH = 29; // 23px label box + 6px gap
const LANE_GAP = 8; // vertical space between seat rows
const AISLE_MARGIN = 4; // extra space above and below the aisle
// Cabin (between the wings) is 229px of the 309px-tall artwork; keep this much padding inside it
const CABIN_RATIO = 229 / 309;
const CABIN_PADDING = 14;

const formatRupee = (amount: number) => `₹${Number(amount).toLocaleString('en-IN')}`;

const seatKey = (s: SeatDynamic) => `${s.Origin}${s.Destination}${s.RowNo}${s.SeatNo}`;

// Seat tile with its seat-back, facing the nose (left). `compact` is the legend size.
// The seat-back is sized to wrap the tile with a small gap between them.
const SeatTile = ({
    state,
    label,
    colorPrimary,
    compact,
}: {
    state: SeatState;
    label?: string;
    colorPrimary: string;
    compact?: boolean;
}) => {
    const { tile, back } = SEAT_STYLES[state];
    const size = compact
        ? {
              tile: 'h-[15.65px] w-[16.43px] mt-[2.8px] rounded-[3.9px]',
              back: 'h-[21.2px] w-[10.6px] ml-[8.6px]',
              backImg: 'w-[21.2px] h-[10.6px]',
          }
        : {
              tile: 'h-[21px] w-[22px] mt-[3.5px] rounded-[5px]',
              back: 'h-[28px] w-[14px] ml-[11.5px]',
              backImg: 'w-[28px] h-[14px]',
          };

    return (
        <div className="relative shrink-0 grid leading-none">
            <div
                className={`col-start-1 row-start-1 flex items-center justify-center overflow-hidden ${size.tile} ${tile}`}
                style={state === 'selected' ? { backgroundColor: colorPrimary } : undefined}
            >
                {state === 'selected' ? (
                    <img src={seatUser} alt="" className="size-[10.5px] rotate-90" />
                ) : (
                    state !== 'unavailable' &&
                    label && <span className="text-[8.5px] leading-none text-black">{label}</span>
                )}
            </div>
            <div
                className={`col-start-1 row-start-1 flex items-center justify-center ${size.back}`}
            >
                <img
                    src={back}
                    alt=""
                    className={`block max-w-none shrink-0 rotate-90 ${size.backImg}`}
                />
            </div>
        </div>
    );
};

const SeatMap: FC<SeatMapProps> = ({ deck, index, passenger, setSelectedSeat, takenSeats }) => {
    const {
        token: { colorPrimary },
    } = theme.useToken();

    const firstSeat = deck[0]?.Seats[0];
    const segmentName = `${firstSeat?.Destination} - ${firstSeat?.Origin}`;
    const isSameSegment = (s: SeatDynamic) => `${s.Destination} - ${s.Origin}` === segmentName;

    const selectedSeat: SeatDynamic | undefined = (passenger?.SeatDynamic || []).find(
        (s: SeatDynamic) => isSameSegment(s) && s.Code !== 'NoSeat'
    );
    const isTakenByOther = (seat: SeatDynamic) =>
        takenSeats.some(s => seatKey(s) === seatKey(seat));
    const isAvailable = (seat: SeatDynamic) => seat.AvailablityType === 1 && !isTakenByOther(seat);

    // Seat letters across the whole cabin, split by the aisle (first half above it)
    const { topLanes, bottomLanes } = useMemo(() => {
        const letters = Array.from(
            new Set(deck.flatMap(row => row.Seats.map(seat => seat.SeatNo).filter(Boolean)))
        ).sort();
        const half = Math.ceil(letters.length / 2);
        return { topLanes: letters.slice(0, half), bottomLanes: letters.slice(half) };
    }, [deck]);

    // Paid seats fall into two price bands (cheaper / pricier), as in the legend
    const priceTiers = useMemo(() => {
        const prices = Array.from(
            new Set(
                deck
                    .flatMap(row => row.Seats)
                    .filter(seat => seat.AvailablityType === 1 && Number(seat.Price) > 0)
                    .map(seat => Number(seat.Price))
            )
        ).sort((a, b) => a - b);
        if (!prices.length) return [];
        const split = prices.length > 1 ? Math.ceil(prices.length / 2) : prices.length;
        return [prices.slice(0, split), prices.slice(split)].filter(band => band.length);
    }, [deck]);

    const getSeatState = (seat: SeatDynamic): SeatState => {
        if (selectedSeat && seatKey(selectedSeat) === seatKey(seat)) return 'selected';
        if (!isAvailable(seat)) return 'unavailable';
        const price = Number(seat.Price);
        if (price <= 0) return 'free';
        return priceTiers[1]?.includes(price) ? 'tier2' : 'tier1';
    };

    const selectSeat = (seat: SeatDynamic) => {
        setSelectedSeat((prev: SeatDynamic[]) => [
            ...(prev || []).filter(s => !isSameSegment(s)),
            seat,
        ]);
    };
    const clearSeat = () => {
        setSelectedSeat((prev: SeatDynamic[]) => (prev || []).filter(s => !isSameSegment(s)));
    };

    const handleSeatClick = (seat: SeatDynamic, state: SeatState) => {
        if (state === 'selected') clearSeat();
        else if (state !== 'unavailable') selectSeat(seat);
    };

    const seatTooltip = (seat: SeatDynamic) =>
        Number(seat.Price) > 0
            ? `${seat.Code} - ₹ ${formatNumberWithLocalString(seat.Price)}`
            : `${seat.Code} - Free`;

    const legend: { state: SeatState; label: string }[] = [
        { state: 'free', label: 'Free' },
        { state: 'selected', label: 'Selected' },
        ...priceTiers.map((band, i) => ({
            state: (i === 0 ? 'tier1' : 'tier2') as SeatState,
            label:
                band.length === 1
                    ? formatRupee(band[0])
                    : `${formatRupee(band[0])} - ${formatRupee(band[band.length - 1])}`,
        })),
    ];

    // Fuselage stretches to fit long cabins (rows) and wide ones (seats across). The artwork
    // scales with it, so the grid offset scales too — that keeps the first seats just behind
    // the front exit marker instead of under it.
    const gridWidth = EXIT_LABEL_WIDTH * 2 + deck.length * SEAT_PITCH;
    const designGridWidth = FUSELAGE.width - FUSELAGE.gridLeft - FUSELAGE.gridRight;
    const planeWidth = Math.max(FUSELAGE.width, (gridWidth * FUSELAGE.width) / designGridWidth);
    const gridLeft = (FUSELAGE.gridLeft * planeWidth) / FUSELAGE.width;
    const laneCount = topLanes.length + bottomLanes.length;
    // lanes + aisle are flex children, so there are `laneCount` gaps between them
    const gridHeight = laneCount * SEAT_HEIGHT + laneCount * LANE_GAP + 10 + AISLE_MARGIN * 2;
    const planeHeight = Math.max(
        FUSELAGE.height,
        Math.ceil((gridHeight + CABIN_PADDING * 2) / CABIN_RATIO)
    );

    const renderLane = (letter: string) => (
        <Flex key={letter} gap={SEAT_GAP} align="center" style={{ height: SEAT_HEIGHT }}>
            {deck.map((row, rowIndex) => {
                const seat = row.Seats.find(s => s.SeatNo === letter);
                if (!seat)
                    return <div key={rowIndex} className="shrink-0" style={{ width: SEAT_WIDTH }} />;
                const state = getSeatState(seat);
                return (
                    <Tooltip
                        key={rowIndex}
                        title={seatTooltip(seat)}
                        color="white"
                        overlayInnerStyle={{ color: colorPrimary }}
                    >
                        <button
                            type="button"
                            aria-label={seat.Code}
                            aria-pressed={state === 'selected'}
                            disabled={state === 'unavailable'}
                            onClick={() => handleSeatClick(seat, state)}
                            className={`block shrink-0 p-0 leading-none bg-transparent border-none ${
                                state === 'unavailable' ? 'cursor-not-allowed' : 'cursor-pointer'
                            }`}
                            style={{ width: SEAT_WIDTH, height: SEAT_HEIGHT }}
                        >
                            <SeatTile
                                state={state}
                                label={`${seat.RowNo}${seat.SeatNo}`}
                                colorPrimary={colorPrimary}
                            />
                        </button>
                    </Tooltip>
                );
            })}
        </Flex>
    );

    // "Exit" sits at the outer edge of the first/last lane, next to the fuselage exit marker
    // Fixed-width box so the seat columns stay aligned whatever the text measures
    const exitLabel = (edge: 'top' | 'bottom') => (
        <div
            className={`flex w-[23px] shrink-0 overflow-visible ${
                edge === 'top' ? 'items-start' : 'items-end'
            }`}
            style={{ height: SEAT_HEIGHT }}
        >
            <span className="whitespace-nowrap text-[11.7px] leading-none tracking-[0.98px] text-[#94a3b8]">
                Exit
            </span>
        </div>
    );
    const laneSpacer = <div className="w-[23px] shrink-0" />;


    // Rear exit marker (33px) centred on the back "Exit" label box (23px)
    const rearExitLeft = gridLeft + EXIT_LABEL_WIDTH + deck.length * SEAT_PITCH - SEAT_GAP + 6 - 5;
    const fuselageScaleY = planeHeight / FUSELAGE.height;

    return (
        <Flex vertical gap={12} className="w-full">
            <Flex gap={24} align="center" wrap="wrap" className="py-3">
                {legend.map(item => (
                    <Flex key={item.state} gap={8} align="center">
                        <SeatTile state={item.state} colorPrimary={colorPrimary} compact />
                        <Typography.Text className="text-sm font-medium text-slate-800 whitespace-nowrap">
                            {item.label}
                        </Typography.Text>
                    </Flex>
                ))}
            </Flex>

            <div key={index} className="w-full overflow-x-auto pb-2">
                <div className="relative" style={{ width: planeWidth, height: planeHeight }}>
                    <img
                        src={fuselage}
                        alt=""
                        className="absolute inset-0 block max-w-none"
                        style={{ width: planeWidth, height: planeHeight }}
                    />
                    <Typography.Text className="absolute left-[60px] top-1/2 -translate-y-1/2 text-[11.7px] font-medium tracking-[0.98px] text-[#94a3b8]">
                        FRONT
                    </Typography.Text>
                    <div
                        className="absolute h-[5.6px] w-[33px] rounded-b-[5.6px] bg-[#FFDADA]"
                        style={{ left: rearExitLeft, top: 41 * fuselageScaleY }}
                    />
                    <div
                        className="absolute h-[5.6px] w-[33px] rounded-t-[5.6px] bg-[#FFDADA]"
                        style={{ left: rearExitLeft, top: 264 * fuselageScaleY }}
                    />

                    <Flex
                        vertical
                        gap={LANE_GAP}
                        className="absolute"
                        style={{ left: gridLeft, top: (planeHeight - gridHeight) / 2 }}
                    >
                        {topLanes.map((letter, i) => (
                            <Flex key={letter} gap={6} align="center">
                                {i === 0 ? exitLabel('top') : laneSpacer}
                                {renderLane(letter)}
                                {i === 0 ? exitLabel('top') : laneSpacer}
                            </Flex>
                        ))}

                        {/* Aisle */}
                        <div className="h-[10px]" style={{ marginBlock: AISLE_MARGIN }} />

                        {bottomLanes.map((letter, i) => (
                            <Flex key={letter} gap={6} align="center">
                                {i === bottomLanes.length - 1 ? exitLabel('bottom') : laneSpacer}
                                {renderLane(letter)}
                                {i === bottomLanes.length - 1 ? exitLabel('bottom') : laneSpacer}
                            </Flex>
                        ))}
                    </Flex>
                </div>
            </div>
        </Flex>
    );
};

export default SeatMap;
