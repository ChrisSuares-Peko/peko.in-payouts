import { Flex } from 'antd';

// Fill widths for successive rows, so the placeholder reads as a ranked bar list.
const FILL_WIDTHS = ['w-full', 'w-4/5', 'w-3/5', 'w-2/5', 'w-1/3', 'w-1/4'];

// Plain grey bars standing in for a section whose data isn't collected yet: no labels or numbers.
const PlaceholderBars = ({ rows }: { rows: number }) => (
    <Flex vertical gap={12}>
        {Array.from({ length: rows }, (_, i) => (
            <Flex key={i} align="center" gap={12}>
                <span className="h-2.5 w-24 shrink-0 rounded-full bg-borderDivider" />
                <div className="h-2 flex-1 rounded-full bg-borderDivider">
                    <div
                        className={`h-2 rounded-full bg-borderStrong ${FILL_WIDTHS[i % FILL_WIDTHS.length]}`}
                    />
                </div>
            </Flex>
        ))}
    </Flex>
);

export default PlaceholderBars;
