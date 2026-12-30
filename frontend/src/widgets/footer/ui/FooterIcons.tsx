import type { ReactNode } from "react";

// The marks of Visual Impact's apps and networks, in one color to sit on the glass.

function Mark({ viewBox, width, children }: { viewBox: string; width: number; children: ReactNode }) {
    return (
        <svg viewBox={viewBox} width={width} height={26} fill="currentColor" aria-hidden="true">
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
    <Mark viewBox="0 0 28 26" width={28}>
        <path
            d="M14 24.3V8M14 19.5C9.5 19.5 6.8 17 6 12.5L3 8.5M6 12.5L7.6 5.5M14 19.5C18.5 19.5 21.2 17 22 12.5L25 8.5M22 12.5L20.4 5.5M14 13L10.8 8.5M14 11L17 6.5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.9}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Mark>
);

export const HorizonMark = () => (
    <Mark viewBox="0 0 30 26" width={30}>
        <path d="M11.3 5.200C11.3 3 12.9 1.2 15 1.200S18.7 3 18.7 5.200Z" />
        <path d="M12.2 6.600H17.800V9.800H12.200ZM11 11H19L20.7 23.200C20.8 24.1 20.2 24.8 19.3 24.800H10.700C9.8 24.8 9.2 24.1 9.3 23.200Z" />
        <path
            d="M8 6.300L2.5 3.600M8 9.800L2.5 12.200M22 6.300L27.5 3.600M22 9.800L27.5 12.2"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
        />
    </Mark>
);

export const LinkedinMark = () => (
    <Mark viewBox="0 0 24 24" width={26}>
        <circle cx="5" cy="5" r="2.3" />
        <path d="M3 9.200H7V21H3ZM9.6 9.200H13.400V10.900C14.1 9.7 15.5 8.9 17.2 8.900C20.3 8.9 21.5 10.9 21.5 14.100V21H17.500V14.800C17.5 13.2 17 12.3 15.7 12.300C14.3 12.3 13.6 13.3 13.6 14.900V21H9.600Z" />
    </Mark>
);
