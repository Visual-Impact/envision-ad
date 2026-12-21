package com.envisionad.webservice.media.exceptions;

/**
 * The screen is part of a subscription an advertiser is currently paying for, so it cannot be
 * deleted or archived until that subscription ends.
 */
public class MediaDeletionNotAllowedException extends RuntimeException {

    /** The stable {@code HttpErrorInfo.code} the frontend keys its message on. */
    public static final String CODE = "MEDIA_IN_LIVE_SUBSCRIPTION";

    public MediaDeletionNotAllowedException(String message) {
        super(message);
    }
}
