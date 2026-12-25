import section from "./Section.module.css";

/** The same words for everyone, except on phones, which get a shorter version. */
export function PhoneText({ full, phone }: { full: string; phone: string }) {
    return (
        <>
            <span className={section.wideOnly}>{full}</span>
            <span className={section.phoneOnly}>{phone}</span>
        </>
    );
}
