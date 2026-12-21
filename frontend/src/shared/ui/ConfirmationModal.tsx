"use client";

import { useRef, useState } from "react";
import { Button, Group, Modal, Text } from "@mantine/core";
import styles from "./ConfirmationModal.module.css";

interface ConfirmationModalProps {
    opened: boolean;
    title?: string;
    message: string | React.ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    confirmColor?: string;
    /** May return a promise: the confirm button then shows a loader and ignores clicks until it settles. */
    onConfirm: () => void | Promise<void>;
    onCancel: () => void;
}

export function ConfirmationModal({
    opened,
    title,
    message,
    confirmLabel,
    cancelLabel,
    confirmColor,
    onConfirm,
    onCancel,
}: ConfirmationModalProps) {
    const [pending, setPending] = useState(false);
    // The ref, not the state, is the guard: two clicks in the same frame both see the stale
    // `pending === false`. A double-clicked "Delete" used to send two DELETEs and 500 the second.
    const inFlight = useRef(false);

    const handleConfirm = async () => {
        if (inFlight.current) return;
        inFlight.current = true;
        setPending(true);
        try {
            await onConfirm();
        } finally {
            inFlight.current = false;
            setPending(false);
        }
    };

    return (
        <Modal
            opened={opened}
            onClose={pending ? () => {} : onCancel}
            title={title}
            centered
            padding="lg"
            radius="lg"
            shadow="lg"
            overlayProps={{ backgroundOpacity: 0.55 }}
            classNames={{ content: styles.modalContent }}
        >
            <Text size="sm">
                {message}
            </Text>

            <Group justify="flex-end" mt="lg">
                <Button variant="default" radius="md" className={styles.cancelButton} onClick={onCancel} disabled={pending}>
                    {cancelLabel}
                </Button>

                <Button color={confirmColor} radius="md" className={styles.confirmButton} onClick={handleConfirm} loading={pending}>
                    {confirmLabel}
                </Button>
            </Group>
        </Modal>
    );
}
