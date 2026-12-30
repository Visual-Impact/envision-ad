package com.envisionad.webservice.media.DataAccessLayer;

public enum Status {
    ACTIVE,
    INACTIVE,
    PENDING,
    REJECTED,
    /**
     * Soft-deleted: the owner removed a screen that had been sold before. The row stays because
     * {@code bundle_subscription_items} still references it as the record of past charges and
     * payouts. Hidden from owner and admin lists, browse and bundle matching; still read by id
     * by the billing-history readers. Terminal: no status transition leaves it.
     */
    ARCHIVED
}
