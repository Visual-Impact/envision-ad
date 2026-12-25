package com.envisionad.webservice.utils;

import com.envisionad.webservice.activecampaign.exceptions.ActiveCampaignAlreadySetException;
import com.envisionad.webservice.activecampaign.exceptions.SwapDebounceException;
import com.envisionad.webservice.admin.exceptions.DuplicateAccountException;
import com.envisionad.webservice.advertisement.exceptions.*;
import com.envisionad.webservice.bundle.exceptions.BundleHasActiveSubscriptionsException;
import com.envisionad.webservice.bundle.exceptions.BundleNoEligibleMediaException;
import com.envisionad.webservice.bundle.exceptions.BundleNotActiveException;
import com.envisionad.webservice.bundle.exceptions.BundleNotFoundException;
import com.envisionad.webservice.bundle.exceptions.NotAdvertiserException;
import com.envisionad.webservice.business.exceptions.*;
import com.envisionad.webservice.payment.exceptions.BundleSubscriptionAlreadyPaidException;
import com.envisionad.webservice.payment.exceptions.BundleSubscriptionNotFoundException;
import com.envisionad.webservice.payment.exceptions.CouponNotFoundException;
import com.envisionad.webservice.payment.exceptions.DuplicateBundleSubscriptionException;
import com.envisionad.webservice.payment.exceptions.DuplicateCouponCodeException;
import com.envisionad.webservice.payment.exceptions.InvalidCouponException;
import com.envisionad.webservice.payment.exceptions.StripeAccountNotOnboardedException;
import com.envisionad.webservice.venue.exceptions.VenueNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import com.envisionad.webservice.media.exceptions.MediaNotFoundException;
import com.envisionad.webservice.media.exceptions.MediaRejectedReactivationException;
import com.envisionad.webservice.media.exceptions.InvalidMediaStatusTransitionException;
import com.envisionad.webservice.proofofdisplay.exceptions.ProofLinkMultiOwnerException;
import com.envisionad.webservice.proofofdisplay.exceptions.ProofLinkNotEditableException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.AccessDeniedException;
import static org.springframework.http.HttpStatus.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestControllerAdvice
public class GlobalControllerHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalControllerHandler.class);

    @ResponseStatus(NOT_FOUND)
    @ExceptionHandler(BusinessNotFoundException.class)
    public HttpErrorInfo handleBusinessNotFoundException(BusinessNotFoundException ex) {
        return createHttpErrorInfo(NOT_FOUND, ex);
    }

    @ResponseStatus(BAD_REQUEST)
    @ExceptionHandler(DuplicateBusinessNameException.class)
    public HttpErrorInfo handleDuplicateBusinessNameException(DuplicateBusinessNameException ex) {
        return createHttpErrorInfo(BAD_REQUEST, ex);
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(DuplicateAccountException.class)
    public HttpErrorInfo handleDuplicateAccountException(DuplicateAccountException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    @ResponseStatus(BAD_REQUEST)
    @ExceptionHandler(BadBusinessRequestException.class)
    public HttpErrorInfo handleBadBusinessException(BadBusinessRequestException ex) {
        return createHttpErrorInfo(BAD_REQUEST, ex);
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(MediaOwnerRoleRemovalBlockedException.class)
    public HttpErrorInfo handleMediaOwnerRoleRemovalBlockedException(MediaOwnerRoleRemovalBlockedException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(AdvertiserRoleRemovalBlockedException.class)
    public HttpErrorInfo handleAdvertiserRoleRemovalBlockedException(AdvertiserRoleRemovalBlockedException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    @ResponseStatus(NOT_FOUND)
    @ExceptionHandler(BusinessEmployeeNotFoundException.class)
    public HttpErrorInfo handleBusinessEmployeeNotFoundException(BusinessEmployeeNotFoundException ex) {
        return createHttpErrorInfo(NOT_FOUND, ex);
    }

    @ResponseStatus(BAD_REQUEST)
    @ExceptionHandler(DuplicateBusinessEmployeeException.class)
    public HttpErrorInfo handleDuplicateBusinessEmployeeException(DuplicateBusinessEmployeeException ex) {
        return createHttpErrorInfo(BAD_REQUEST, ex);
    }

    @ResponseStatus(NOT_FOUND)
    @ExceptionHandler(InvitationNotFoundException.class)
    public HttpErrorInfo handleInvitationNotFoundException(InvitationNotFoundException ex) {
        return createHttpErrorInfo(NOT_FOUND, ex);
    }

    @ResponseStatus(BAD_REQUEST)
    @ExceptionHandler(BadInvitationRequestException.class)
    public HttpErrorInfo handleBadInvitationRequestException(BadInvitationRequestException ex) {
        return createHttpErrorInfo(BAD_REQUEST, ex);
    }

    @ResponseStatus(NOT_FOUND)
    @ExceptionHandler(VerificationNotFoundException.class)
    public HttpErrorInfo handleVerificationNotFoundException(VerificationNotFoundException ex) {
        return createHttpErrorInfo(NOT_FOUND, ex);
    }

    @ResponseStatus(BAD_REQUEST)
    @ExceptionHandler(BusinessAlreadyVerifiedException.class)
    public HttpErrorInfo handleBusinessAlreadyVerifiedException(BusinessAlreadyVerifiedException ex) {
        return createHttpErrorInfo(BAD_REQUEST, ex);
    }

    @ResponseStatus(BAD_REQUEST)
    @ExceptionHandler(BadVerificationRequestException.class)
    public HttpErrorInfo handleBadVerificationRequestException(BadVerificationRequestException ex) {
        return createHttpErrorInfo(BAD_REQUEST, ex);
    }

    @ResponseStatus(BAD_REQUEST)
    @ExceptionHandler(IllegalArgumentException.class)
    public HttpErrorInfo handleIllegalArgumentException(IllegalArgumentException ex) {
        return createHttpErrorInfo(BAD_REQUEST, ex);
    }

    @ResponseStatus(HttpStatus.UNPROCESSABLE_ENTITY)
    @ExceptionHandler(InvalidAdTypeException.class)
    public HttpErrorInfo handleInvalidAdType(InvalidAdTypeException ex) {
        return createHttpErrorInfo(HttpStatus.UNPROCESSABLE_ENTITY, ex);
    }

    @ResponseStatus(HttpStatus.UNPROCESSABLE_ENTITY)
    @ExceptionHandler(VideoTooLongException.class)
    public HttpErrorInfo handleVideoTooLong(VideoTooLongException ex) {
        return createHttpErrorInfo(HttpStatus.UNPROCESSABLE_ENTITY, ex);
    }

    @ResponseStatus(NOT_FOUND)
    @ExceptionHandler(AdCampaignNotFoundException.class)
    public HttpErrorInfo handleAdCampaignNotFoundException(AdCampaignNotFoundException ex) {
        return createHttpErrorInfo(NOT_FOUND, ex);
    }

    @ResponseStatus(NOT_FOUND)
    @ExceptionHandler(AdNotFoundException.class)
    public HttpErrorInfo handleAdNotFoundException(AdNotFoundException ex) {
        return createHttpErrorInfo(NOT_FOUND, ex);
    }

    @ResponseStatus(NOT_FOUND)
    @ExceptionHandler(MediaNotFoundException.class)
    public HttpErrorInfo handleMediaNotFoundException(MediaNotFoundException ex) {
        return createHttpErrorInfo(NOT_FOUND, ex);
    }

    @ResponseStatus(NOT_FOUND)
    @ExceptionHandler(VenueNotFoundException.class)
    public HttpErrorInfo handleVenueNotFoundException(VenueNotFoundException ex) {
        return createHttpErrorInfo(NOT_FOUND, ex);
    }

    @ResponseStatus(NOT_FOUND)
    @ExceptionHandler(BundleNotFoundException.class)
    public HttpErrorInfo handleBundleNotFoundException(BundleNotFoundException ex) {
        return createHttpErrorInfo(NOT_FOUND, ex);
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(BundleHasActiveSubscriptionsException.class)
    public HttpErrorInfo handleBundleHasActiveSubscriptionsException(
            BundleHasActiveSubscriptionsException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(BundleNotActiveException.class)
    public HttpErrorInfo handleBundleNotActiveException(BundleNotActiveException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(BundleNoEligibleMediaException.class)
    public HttpErrorInfo handleBundleNoEligibleMediaException(BundleNoEligibleMediaException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(MediaRejectedReactivationException.class)
    public HttpErrorInfo handleMediaRejectedReactivationException(MediaRejectedReactivationException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(InvalidMediaStatusTransitionException.class)
    public HttpErrorInfo handleInvalidMediaStatusTransitionException(InvalidMediaStatusTransitionException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    @ResponseStatus(NOT_FOUND)
    @ExceptionHandler(BundleSubscriptionNotFoundException.class)
    public HttpErrorInfo handleBundleSubscriptionNotFoundException(
            BundleSubscriptionNotFoundException ex) {
        return createHttpErrorInfo(NOT_FOUND, ex);
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(BundleSubscriptionAlreadyPaidException.class)
    public HttpErrorInfo handleBundleSubscriptionAlreadyPaidException(
            BundleSubscriptionAlreadyPaidException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(DuplicateBundleSubscriptionException.class)
    public HttpErrorInfo handleDuplicateBundleSubscriptionException(
            DuplicateBundleSubscriptionException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(CampaignHasNoAdsException.class)
    public HttpErrorInfo handleCampaignHasNoAdsException(CampaignHasNoAdsException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    @ResponseStatus(FORBIDDEN)
    @ExceptionHandler({SecurityException.class, AccessDeniedException.class})
    public HttpErrorInfo handleForbidden(Exception ex) {
        return createHttpErrorInfo(FORBIDDEN, ex);
    }

    @ResponseStatus(FORBIDDEN)
    @ExceptionHandler(NotAdvertiserException.class)
    public HttpErrorInfo handleNotAdvertiserException(NotAdvertiserException ex) {
        return new HttpErrorInfo(FORBIDDEN, ex.getMessage(), "NOT_ADVERTISER");
    }

    @ResponseStatus(FORBIDDEN)
    @ExceptionHandler(BusinessNotVerifiedException.class)
    public HttpErrorInfo handleBusinessNotVerifiedException(BusinessNotVerifiedException ex) {
        return new HttpErrorInfo(FORBIDDEN, ex.getMessage(), "BUSINESS_NOT_VERIFIED");
    }

    @ResponseStatus(NOT_FOUND)
    @ExceptionHandler(CouponNotFoundException.class)
    public HttpErrorInfo handleCouponNotFoundException(CouponNotFoundException ex) {
        return createHttpErrorInfo(NOT_FOUND, ex);
    }

    @ResponseStatus(BAD_REQUEST)
    @ExceptionHandler(DuplicateCouponCodeException.class)
    public HttpErrorInfo handleDuplicateCouponCodeException(DuplicateCouponCodeException ex) {
        return createHttpErrorInfo(BAD_REQUEST, ex);
    }

    @ResponseStatus(BAD_REQUEST)
    @ExceptionHandler(InvalidCouponException.class)
    public HttpErrorInfo handleInvalidCouponException(InvalidCouponException ex) {
        return new HttpErrorInfo(BAD_REQUEST, ex.getMessage(), ex.getCode());
    }

    @ResponseStatus(FORBIDDEN)
    @ExceptionHandler(StripeAccountNotOnboardedException.class)
    public HttpErrorInfo handleStripeAccountNotOnboardedException(StripeAccountNotOnboardedException ex) {
        return new HttpErrorInfo(FORBIDDEN, ex.getMessage(), "STRIPE_NOT_ONBOARDED");
    }

    @ResponseStatus(BAD_REQUEST)
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public HttpErrorInfo handleMethodArgumentNotValid(MethodArgumentNotValidException ex) {
        return createHttpErrorInfo(BAD_REQUEST, ex);
    }

    /**
     * A request for a path no controller or static resource serves. In prod these are almost all
     * bots probing for leaked config ({@code /api/.env}, {@code /api/config.json}), which used to
     * fall through to the catch-all below and log a 500 with a full stack trace. One WARN line
     * without the exception keeps them out of the ERROR log while a frontend calling a wrong
     * {@code /api/...} path stays visible. Under Boot's defaults only
     * {@link NoResourceFoundException} fires; {@link NoHandlerFoundException} is listed so the
     * behaviour holds if static resource mapping is ever turned off.
     */
    @ResponseStatus(NOT_FOUND)
    @ExceptionHandler({NoResourceFoundException.class, NoHandlerFoundException.class})
    public HttpErrorInfo handleNoRouteFound(Exception ex, HttpServletRequest request) {
        log.warn("No route for {} {}", request.getMethod(), request.getRequestURI());
        return createHttpErrorInfo(NOT_FOUND, ex);
    }

    @ResponseStatus(INTERNAL_SERVER_ERROR)
    @ExceptionHandler(Exception.class)
    public HttpErrorInfo handleUnexpectedException(Exception ex) {
        log.error("Unhandled exception", ex);
        return createHttpErrorInfo(INTERNAL_SERVER_ERROR, ex);

    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(ActiveCampaignAlreadySetException.class)
    public HttpErrorInfo handleActiveCampaignAlreadySetException(ActiveCampaignAlreadySetException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    /**
     * The only handler that returns a body field beyond the standard four: the frontend renders a
     * live countdown from {@code retryAfterSeconds} rather than making the advertiser guess.
     */
    @ResponseStatus(TOO_MANY_REQUESTS)
    @ExceptionHandler(SwapDebounceException.class)
    public HttpErrorInfo handleSwapDebounceException(SwapDebounceException ex) {
        return new HttpErrorInfo(TOO_MANY_REQUESTS, ex.getMessage(), "SWAP_DEBOUNCED",
                ex.getRetryAfterSeconds());
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(CampaignIsActiveCampaignException.class)
    public HttpErrorInfo handleCampaignIsActiveCampaignException(CampaignIsActiveCampaignException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(CampaignIsArchivedException.class)
    public HttpErrorInfo handleCampaignIsArchivedException(CampaignIsArchivedException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(LastActiveCampaignCreativeCannotBeDeletedException.class)
    public HttpErrorInfo handleLastActiveCampaignCreativeCannotBeDeletedException(
            LastActiveCampaignCreativeCannotBeDeletedException ex) {
        return createHttpErrorInfo(CONFLICT, ex);
    }

    /**
     * P12: the two proof-link conflicts carry a {@code code} so the media-owner page can say why
     * (network-wide bundle vs. subscription no longer running) instead of a generic error.
     */
    @ResponseStatus(CONFLICT)
    @ExceptionHandler(ProofLinkMultiOwnerException.class)
    public HttpErrorInfo handleProofLinkMultiOwnerException(ProofLinkMultiOwnerException ex) {
        return new HttpErrorInfo(CONFLICT, ex.getMessage(), "PROOF_LINK_MULTI_OWNER");
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(ProofLinkNotEditableException.class)
    public HttpErrorInfo handleProofLinkNotEditableException(ProofLinkNotEditableException ex) {
        return new HttpErrorInfo(CONFLICT, ex.getMessage(), "PROOF_LINK_NOT_EDITABLE");
    }

    @ResponseStatus(CONFLICT)
    @ExceptionHandler(DataIntegrityViolationException.class)
    public HttpErrorInfo handleDataIntegrityViolationException(DataIntegrityViolationException ex) {
        log.warn("Data integrity violation", ex);
        return new HttpErrorInfo(CONFLICT, "The request could not be completed due to a conflicting database state.");
    }

    private HttpErrorInfo createHttpErrorInfo(HttpStatus httpStatus, Exception ex) {
        final String message = ex.getMessage();

        return new HttpErrorInfo(httpStatus, message);
    }
}
