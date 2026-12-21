package com.envisionad.webservice.media.exceptions;

/**
 * The screen is part of a subscription an advertiser is currently paying for, so it cannot be
 * deleted or archived until that subscription ends.
 */
public class MediaDeletionNotAllowedException extends RuntimeException {

    public MediaDeletionNotAllowedException(String message) {
        super(message);
    }
}
