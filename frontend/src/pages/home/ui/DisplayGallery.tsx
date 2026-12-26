"use client";

import { useEffect, useRef, useState } from "react";
import { Carousel } from "@mantine/carousel";
import type { EmblaCarouselType } from "embla-carousel";
import AutoScroll from "embla-carousel-auto-scroll";
import Image from "next/image";
import { Box, Container, ActionIcon, Group } from "@mantine/core";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { FishSchool, SeaScene } from "./SeaLife";
import { useNear } from "../lib/useNear";
import section from "./Section.module.css";
import classes from "./DisplayGallery.module.css";
import "@mantine/carousel/styles.css";

// Bundled fallback photos, shown until an admin uploads a custom set via
// Dashboard → App Settings. Files live in public/images/home-page-gallery-pictures.
const DEFAULT_IMAGES = [
    "IMG_5900.jpg",
    "IMG_6006.jpg",
    "IMG_6095.jpg",
    "IMG_6148.jpg",
    "IMG_5669.jpg",
    "IMG_6101.jpg",
].map((file) => `/images/home-page-gallery-pictures/${file}`);

// Uploaded photos come straight from the camera (often several MB). Ask
// Cloudinary for a resized, modern-format copy instead: phones arriving from
// an ad load the gallery on mobile data.
const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)/;
const isCloudinary = (src: string) => CLOUDINARY_UPLOAD.test(src);
const cloudinarySized = (src: string) => src.replace(CLOUDINARY_UPLOAD, "$1f_auto,q_auto,c_limit,w_900/");

interface DisplayGalleryProps {
    /** Admin-managed Cloudinary image URLs. When empty, the bundled defaults show. */
    images?: string[];
}

// Admin-managed via Dashboard → App Settings → Homepage Gallery.
export function DisplayGallery({ images }: DisplayGalleryProps) {
    const t = useTranslations("homepage.gallery");
    const [embla, setEmbla] = useState<EmblaCarouselType | null>(null);
    const cardsRef = useRef<HTMLDivElement>(null);
    const near = useNear(cardsRef);
    const slides = images && images.length > 0 ? images : DEFAULT_IMAGES;

    // Stable plugin instance (embla plugins must not be recreated every render).
    // Slow continuous drift; pauses while the admin/visitor drags, then resumes.
    // Lazy useState initializer (not a ref) so it's safe to read during render.
    const [autoScroll] = useState(() => AutoScroll({ speed: 0.6, stopOnInteraction: false, stopOnMouseEnter: true }));

    // Off screen the drift rests. It only goes on if it was still going: the
    // arrows stop it for good.
    useEffect(() => {
        const root = embla?.rootNode();
        if (!root) return;
        let resting = false;
        const io = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting && autoScroll.isPlaying()) {
                autoScroll.stop();
                resting = true;
            } else if (entry.isIntersecting && resting) {
                autoScroll.play(0);
                resting = false;
            }
        });
        io.observe(root);
        return () => io.disconnect();
    }, [embla, autoScroll]);

    return (
        <Box component="section" className={`${section.screen} ${classes.section}`}>
            <SeaScene>
                <FishSchool className={classes.school} toLeft />
            </SeaScene>
            <Container size={1280} className={classes.container}>
                <h2 className={`${section.title} ${classes.heading}`}>
                    {t("titlePart1")} {t("titlePart2")}
                </h2>

                <Carousel
                    ref={cardsRef}
                    data-mascot="photos"
                    classNames={{ root: classes.carousel, viewport: classes.viewport, container: classes.slides }}
                    withControls={false}
                    slideSize={{ base: "78%", xs: "42%", sm: "32%", md: "25%" }}
                    slideGap="md"
                    emblaOptions={{ align: "start", dragFree: true, loop: true }}
                    plugins={[autoScroll]}
                    getEmblaApi={setEmbla}
                >
                    {slides.map((src, index) => (
                        <Carousel.Slide key={`${src}-${index}`}>
                            <div className={classes.card}>
                                {near && (
                                    <Image
                                        src={isCloudinary(src) ? cloudinarySized(src) : src}
                                        unoptimized={isCloudinary(src)}
                                        fill
                                        // Phones: twice its pixels is as sharp as the eye sees, three times only weighs more.
                                        sizes="(max-width: 36em) 62vw, (max-width: 48em) 42vw, (max-width: 62em) 32vw, 25vw"
                                        alt={t("imageAlt", { index: index + 1 })}
                                        className={classes.image}
                                    />
                                )}
                            </div>
                        </Carousel.Slide>
                    ))}
                </Carousel>

                <Group justify="flex-end" gap="sm" className={classes.controls}>
                    <ActionIcon
                        variant="default"
                        radius="xl"
                        size={48}
                        className={classes.control}
                        onClick={() => {
                            autoScroll.stop();
                            embla?.scrollPrev();
                        }}
                        aria-label={t("previous")}
                    >
                        <IconChevronLeft size={22} stroke={1.6} />
                    </ActionIcon>
                    <ActionIcon
                        variant="default"
                        radius="xl"
                        size={48}
                        className={classes.control}
                        onClick={() => {
                            autoScroll.stop();
                            embla?.scrollNext();
                        }}
                        aria-label={t("next")}
                    >
                        <IconChevronRight size={22} stroke={1.6} />
                    </ActionIcon>
                </Group>
            </Container>
        </Box>
    );
}
