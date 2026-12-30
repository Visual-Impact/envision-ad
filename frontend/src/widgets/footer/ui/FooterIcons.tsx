import type { ReactNode } from "react";

// The marks of Visual Impact's apps and networks, in one color to sit on the glass.

function Mark({ viewBox, width, height = 26, children }: { viewBox: string; width: number; height?: number; children: ReactNode }) {
    return (
        <svg viewBox={viewBox} width={width} height={height} fill="currentColor" aria-hidden="true">
            {children}
        </svg>
    );
}

export const MontraMark = () => (
    <Mark viewBox="4 26 152 112" width={35}>
        <path d="M69.5 33C71.5 28 77.5 29 77.5 35V93C77.5 97 74.5 99 71.5 99H18.5C12.5 99 10.5 94 15.5 90C38.5 77 58.5 59 69.5 33Z" />
        <path d="M138.5 33C140.5 28 146.5 29 146.5 35V93C146.5 97 143.5 99 140.5 99H87.5C81.5 99 79.5 94 84.5 90C107.5 77 127.5 59 138.5 33Z" />
        <path d="M14 110H146C152 110 154 114 151 119C145 129 136 134 124 134H36C24 134 15 129 9 119C6 114 8 110 14 110Z" />
    </Mark>
);

export const AxoMark = () => (
    <Mark viewBox="-10 10 420 236" width={43}>
        <path
            d="M96 70L62 28M66 116L20 90M62 164H8M304 70L338 28M334 116L380 90M338 164H392"
            fill="none"
            stroke="currentColor"
            strokeWidth={26}
            strokeLinecap="round"
        />
        <rect x="106" y="96" width="188" height="128" rx="38" fill="none" stroke="currentColor" strokeWidth={32} />
    </Mark>
);

export const RecifMark = () => (
    <Mark viewBox="0 0 48 48" width={30} height={30}>
        <path
            d="M24 43.5V20M24 33C16 32 12 27.5 12.5 20M24 33C32 32 36 27.5 35.5 20M12.5 21C8.5 19.5 6 16.5 5.5 12.5M12.5 21C13 15.5 15 11 18 7M35.5 21C39.5 19.5 42 16.5 42.5 12.5M35.5 21C35 15.5 33 11 30 7"
            fill="none"
            stroke="currentColor"
            strokeWidth={5.4}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Mark>
);

export const HorizonMark = () => (
    <Mark viewBox="0 0 48 48" width={32} height={32}>
        <g stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
            <path d="M19.5 19H28.5L31.5 41.5Q31.7 43.5 29.7 43.5H18.3Q16.3 43.5 16.5 41.5Z" strokeWidth={1.5} />
            <path d="M18 8.5Q24 1.5 30 8.5Z" strokeWidth={2.5} />
            <path d="M13 11.5L4.5 7.5M13 17L4.5 21M35 11.5L43.5 7.5M35 17L43.5 21" fill="none" strokeWidth={3.6} />
        </g>
        <rect x="20" y="10.5" width="8" height="6" rx="2" />
    </Mark>
);

export const LinkedinMark = () => (
    <Mark viewBox="0 0 24 24" width={26}>
        <circle cx="5" cy="5" r="2.3" />
        <path d="M3 9.200H7V21H3ZM9.6 9.200H13.400V10.900C14.1 9.7 15.5 8.9 17.2 8.900C20.3 8.9 21.5 10.9 21.5 14.100V21H17.500V14.800C17.5 13.2 17 12.3 15.7 12.300C14.3 12.3 13.6 13.3 13.6 14.900V21H9.600Z" />
    </Mark>
);
