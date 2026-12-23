"use client";

import { Image, Text, Tooltip } from "@mantine/core";
import styles from "./MediaCard.module.css";
import { useLocale, useTranslations } from "next-intl";
import { getJoinedAddress, MonthlyScheduleModel } from "../model/media";
import { Venue } from "@/entities/venue/@x/media";
import { useState } from "react";
import { MediaLocation } from "@/entities/media-location/@x/media";
import { formatCurrency } from "@/shared/lib/formatCurrency";
import calculateWeeklyImpressions from "../lib/calculateWeeklyImpressions";
import { ImgNotFound } from "@/shared/lib/placeholder-image";
import { IconEye, IconMapPin } from "@tabler/icons-react";

export interface MediaCardProps {
    index: string;
    href?: string;
    title: string;
    organizationId: string;
    organizationName: string;
    mediaLocation?: MediaLocation;
    resolution: string;
    price: number;
    typeOfDisplay: string;
    imageUrl?: string | null;
    imageRatio?: number;
    dailyImpressions: number;
    schedule: MonthlyScheduleModel;
    venue?: Venue | null;
    /**
     * P4: the signed-in advertiser's business type is this screen's venue, so no bundle they
     * subscribe to will include it. Greys the card out and says why; it stays clickable.
     */
    unavailableForBusinessType?: boolean;
}

function MediaCard({
                       index,
                       href,
                       imageUrl,
                       title,
                       organizationName,
                       mediaLocation,
                       resolution,
                       typeOfDisplay,
                       price,
                       dailyImpressions,
                       schedule,
                       imageRatio,
                       venue,
                       unavailableForBusinessType
                   }: MediaCardProps) {
    const [imageLoaded, setImageLoaded] = useState(false);

    // Reset the loaded flag when the image itself changes. Adjusting state
    // during render (rather than in an effect) for a prop change is the
    // pattern React recommends — see
    // https://react.dev/reference/react/useState#storing-information-from-previous-renders
    const [prevImageUrl, setPrevImageUrl] = useState(imageUrl);
    if (imageUrl !== prevImageUrl) {
        setPrevImageUrl(imageUrl);
        setImageLoaded(false);
    }

    const t = useTranslations("mediacard");
    const t2 = useTranslations("mediaPage");
    const locale = useLocale();

    const weeklyImpressions = calculateWeeklyImpressions(
        dailyImpressions,
        schedule.weeklySchedule ?? []
    );

    const locationText = mediaLocation
        ? getJoinedAddress([mediaLocation.city, mediaLocation.province])
        : null;

    let translatedTypeOfDisplay: string;
    try {
        translatedTypeOfDisplay = t(`typeOfDisplay.${typeOfDisplay}`);
    } catch {
        translatedTypeOfDisplay = typeOfDisplay;
    }

    return (
        <a
            href={"/medias/" + href}
            id={"MediaCard" + index}
            className={styles.card}
            data-unavailable={unavailableForBusinessType || undefined}
            aria-label={unavailableForBusinessType
                ? `View Details for ${title} (${t("unavailableForBusinessType")})`
                : `View Details for ${title}`}
        >
            <div className={styles.media} style={imageRatio ? { aspectRatio: imageRatio } : undefined}>
                <Image
                    src={imageUrl}
                    alt={title}
                    className={styles.image}
                    fit="cover"
                    radius={0}
                    fallbackSrc={ImgNotFound(t2("imageNotFound"))}
                    onLoad={() => setImageLoaded(true)}
                    onError={() => setImageLoaded(true)}
                    data-loaded={imageLoaded || !imageUrl || undefined}
                />
                {venue && (
                    <span className={styles.venue}>
                        <span className={styles.dot} style={{ background: venue.colorCode }} aria-hidden="true" />
                        <span className={styles.venueName}>{locale === "fr" ? venue.nameFr : venue.nameEn}</span>
                    </span>
                )}
            </div>

            <div className={styles.body}>
                <Text id={"MediaCardOrganizationName" + index} className={styles.organization} lineClamp={1}>
                    {organizationName}
                </Text>
                <Text id={"MediaCardTitle" + index} className={styles.title} lineClamp={2}>
                    {title}
                </Text>

                <div className={styles.facts}>
                    <span className={styles.fact}>
                        <IconEye size={16} stroke={1.8} aria-hidden="true" />
                        <span id={"MediaCardImpressions" + index}>{t("weeklyImpressions", { weeklyImpressions })}</span>
                    </span>
                    {locationText && (
                        <span className={styles.fact}>
                            <IconMapPin size={16} stroke={1.8} aria-hidden="true" />
                            <span id={"MediaCardAddress" + index}>{locationText}</span>
                        </span>
                    )}
                </div>

                <div className={styles.foot}>
                    <span id={"MediaCardPrice" + index} className={styles.price}>
                        {t.rich("perWeek", {
                            price: formatCurrency(price, { locale }),
                            unit: (chunks) => <span className={styles.unit}>{chunks}</span>,
                        })}
                    </span>
                    <span className={styles.specs}>
                        {unavailableForBusinessType && (
                            <Tooltip label={t("unavailableForBusinessTypeHint")} multiline w={240} withArrow>
                                <span className={styles.unavailable}>{t("unavailableForBusinessType")}</span>
                            </Tooltip>
                        )}
                        <span className={styles.spec}>{resolution}</span>
                        <span className={styles.spec}>{translatedTypeOfDisplay}</span>
                    </span>
                </div>
            </div>
        </a>
    );
}

export default MediaCard;