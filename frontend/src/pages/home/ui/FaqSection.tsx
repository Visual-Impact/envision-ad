"use client";

import { Accordion, Box, Container } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { Bubbles, SeaItem, SeaScene } from "./SeaLife";
import section from "./Section.module.css";
import classes from "./FaqSection.module.css";

/** Common questions, answered only with behaviour the product already has. */
export function FaqSection() {
    const t = useTranslations("homepage.faq");
    const items = t.raw("items") as { q: string; a: string }[];

    return (
        <Box component="section" className={classes.section} aria-labelledby="home-faq-title">
            <SeaScene>
                <Bubbles count={8} seed={6} sides />
            </SeaScene>
            <Container size={1280} className={classes.grid}>
                <div className={classes.head}>
                    <h2 id="home-faq-title" className={section.title}>
                        {t("title")}
                    </h2>
                    <SeaScene className={classes.sea}>
                        <SeaItem name="jelly" className={classes.jelly} />
                    </SeaScene>
                </div>

                <Accordion
                    chevron={
                        <span className={classes.icon}>
                            <IconPlus size={18} stroke={2.2} />
                        </span>
                    }
                    disableChevronRotation
                    chevronSize={36}
                    classNames={{
                        root: classes.accordion,
                        item: classes.item,
                        control: classes.control,
                        label: classes.label,
                        chevron: classes.chevron,
                        content: classes.content,
                    }}
                    defaultValue="0"
                >
                    {items.map((item, i) => (
                        <Accordion.Item key={item.q} value={String(i)}>
                            <Accordion.Control>{item.q}</Accordion.Control>
                            <Accordion.Panel>{item.a}</Accordion.Panel>
                        </Accordion.Item>
                    ))}
                </Accordion>
            </Container>
        </Box>
    );
}
