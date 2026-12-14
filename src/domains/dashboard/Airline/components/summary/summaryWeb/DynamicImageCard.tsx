import { Flex, Image, Typography } from 'antd';

import { airlineLogoUrl } from '@utils/airlineLogo';

import { retrieveAirlineName } from '../../../utils/airlineData';

interface DynamicImageCardProps {
    item: any;
}

export default function DynamicImageCard({ item }: DynamicImageCardProps) {
    function capitalizeFirstLetter(string: string) {
        return string.charAt(0).toUpperCase() + string.slice(1).toLowerCase();
    }
    // const operatingAirlines = flightSegments.map(
    //     (segment: { operatingAirline: any }) => segment.operatingAirline
    // );
    // const uniqueOperatingAirlines = [...new Set(operatingAirlines)];
    const uniqueOperatingAirlines = [item[0].Airline.AirlineCode];
    const logo = airlineLogoUrl(item[0].Airline.AirlineCode);

    const flightNumbers = item.map(
        (segment: any) => `${segment.Airline.AirlineCode}-${segment.Airline.FlightNumber}`
    );
    const uniqueFlightNumbers = [...new Set(flightNumbers)].join(' | ');
    return uniqueOperatingAirlines.length > 1 ? (
        <Flex vertical align="center" justify="center">
            {uniqueOperatingAirlines.map((v, i) => (
                <Image
                    key={i}
                    preview={false}
                    width={60}
                    alt={item[0].v}
                    src={airlineLogoUrl(v)}
                />
            ))}
            <Typography.Text className="text-center mt-1 text-sm font-normal text-[#6B6B6B]">
                Multiple Airlines
            </Typography.Text>
        </Flex>
    ) : (
        <>
            <Image preview={false} width={80} alt={logo} src={logo} />
            <Typography.Text className="capitalize text-center mt-2 font-medium">
                {capitalizeFirstLetter(retrieveAirlineName(item[0].Airline.AirlineCode))}
            </Typography.Text>
            <Typography.Text className="capitalize text-center md:text-xs">
                {uniqueFlightNumbers}
            </Typography.Text>
        </>
    );
}
