package com.envisionad.webservice.media.PresentationLayer;

import com.envisionad.webservice.bundle.dataaccesslayer.Bundle;
import com.envisionad.webservice.bundle.dataaccesslayer.BundleRepository;
import com.envisionad.webservice.bundle.dataaccesslayer.BundleRuleType;
import com.envisionad.webservice.business.dataaccesslayer.*;
import com.envisionad.webservice.config.BaseIntegrationTest;
import com.envisionad.webservice.media.DataAccessLayer.Media;
import com.envisionad.webservice.media.DataAccessLayer.MediaLocation;
import com.envisionad.webservice.media.DataAccessLayer.MediaLocationRepository;
import com.envisionad.webservice.media.DataAccessLayer.MediaRepository;
import com.envisionad.webservice.media.DataAccessLayer.Status;
import com.envisionad.webservice.media.DataAccessLayer.TypeOfDisplay;
import com.envisionad.webservice.media.PresentationLayer.Models.MediaRequestModel;
import com.envisionad.webservice.media.PresentationLayer.Models.MediaStatusPatchRequestModel;
import com.envisionad.webservice.media.PresentationLayer.Models.ScheduleModel;
import com.envisionad.webservice.media.PresentationLayer.Models.WeeklyScheduleEntry;
import com.envisionad.webservice.payment.dataaccesslayer.BundleSubscription;
import com.envisionad.webservice.payment.dataaccesslayer.BundleSubscriptionItem;
import com.envisionad.webservice.payment.dataaccesslayer.BundleSubscriptionItemRepository;
import com.envisionad.webservice.payment.dataaccesslayer.BundleSubscriptionRepository;
import com.envisionad.webservice.payment.dataaccesslayer.BundleSubscriptionStatus;
import com.envisionad.webservice.payment.dataaccesslayer.StripeAccount;
import com.envisionad.webservice.payment.dataaccesslayer.StripeAccountRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.reactive.function.BodyInserters;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

class MediaControllerIntegrationTest extends BaseIntegrationTest {

        private final String BASE_URI_MEDIA = "/api/v1/media";
        private final String BUSINESS_ID = UUID.randomUUID().toString();

        @Autowired
        private BusinessRepository businessRepository;

        @Autowired
        private EmployeeRepository employeeRepository;

        @Autowired
        private StripeAccountRepository stripeAccountRepository;

        @Autowired
        private MediaRepository mediaRepository;

        @Autowired
        private MediaLocationRepository mediaLocationRepository;

        @Autowired
        private BundleSubscriptionRepository bundleSubscriptionRepository;

        @Autowired
        private BundleSubscriptionItemRepository bundleSubscriptionItemRepository;

        @Autowired
        private BundleRepository bundleRepository;

        private String mediaId;
        private String mediaLocationId;

        @BeforeEach
        void setUp() {
                bundleSubscriptionItemRepository.deleteAll();
                bundleSubscriptionRepository.deleteAll();
                bundleRepository.deleteAll();
                mediaRepository.deleteAll();
                mediaLocationRepository.deleteAll();
                stripeAccountRepository.deleteAll();
                employeeRepository.deleteAll();
                businessRepository.deleteAll();

                Jwt jwt = Jwt.withTokenValue("mock-token")
                                .header("alg", "none")
                                .claim("sub", "auth0|65702e81e9661e14ab3aac89")
                                .claim("scope", "read write")
                                .claim("permissions", List.of(
                                                "create:employee",
                                                "create:media",
                                                "delete:employee",
                                                "readAll:media",
                                                "read:employee",
                                                "update:business",
                                                "update:media"))
                                .build();
                when(jwtDecoder.decode("mock-token")).thenReturn(jwt);

                // Create Business (required by BusinessService.getBusinessByUserId)
                Business business = new Business();
                business.setBusinessId(new BusinessIdentifier(BUSINESS_ID));
                business.setName("Test Business");
                business.setOwnerId("auth0|65702e81e9661e14ab3aac89");
                business.setOrganizationSize(OrganizationSize.SMALL);
                business.setVerified(true);
                Address address = new Address();
                address.setStreet("123 Test St");
                address.setCity("Toronto");
                address.setState("ON");
                address.setZipCode("M5H 1A1");
                address.setCountry("Canada");
                business.setAddress(address);
                Roles roles = new Roles();
                roles.setMediaOwner(true);
                business.setRoles(roles);
                businessRepository.save(business);

                // Create Employee (required by BusinessService.getBusinessByUserId and media auth checks)
                Employee employee = new Employee();
                employee.setEmployeeId(new EmployeeIdentifier());
                employee.setUserId("auth0|65702e81e9661e14ab3aac89");
                employee.setBusinessId(new BusinessIdentifier(BUSINESS_ID));
                employeeRepository.save(employee);

                // Create StripeAccount (required to pass onboarding check when adding media)
                StripeAccount stripeAccount = new StripeAccount();
                stripeAccount.setBusinessId(BUSINESS_ID);
                stripeAccount.setStripeAccountId("acct_test_" + BUSINESS_ID.replace("-", "").substring(0, 16));
                stripeAccount.setOnboardingComplete(true);
                stripeAccount.setChargesEnabled(true);
                stripeAccount.setPayoutsEnabled(true);
                stripeAccountRepository.save(stripeAccount);

                MediaLocation location = new MediaLocation();
                location.setName("Downtown Billboard A");
                location.setBusinessId(UUID.fromString(BUSINESS_ID));
                location.setCountry("Canada");
                location.setProvince("ON");
                location.setCity("Toronto");
                location.setStreet("123 King St W");
                location.setPostalCode("M5H 1A1");
                location.setLatitude(43.651070);
                location.setLongitude(-79.347015);
                mediaLocationRepository.save(location);
                this.mediaLocationId = location.getId().toString();

                Media media = new Media();
                media.setMediaLocation(location);
                media.setTitle("Downtown Digital Board");
                media.setMediaOwnerName("MetroAds");
                media.setTypeOfDisplay(TypeOfDisplay.DIGITAL);
                media.setLoopDuration(30);
                media.setResolution("1920x1080");

                media.setWidth(1920.0);
                media.setHeight(1080.0);
                media.setPrice(new BigDecimal("150.00"));
                media.setDailyImpressions(25000);
                media.setStatus(Status.ACTIVE);
                media.setBusinessId(UUID.fromString(BUSINESS_ID));

                ScheduleModel schedule = new ScheduleModel();
                WeeklyScheduleEntry entry = new WeeklyScheduleEntry();
                entry.setDayOfWeek("Monday");
                entry.setActive(true);
                entry.setStartTime("09:00");
                entry.setEndTime("17:00");
                schedule.setWeeklySchedule(List.of(entry));
                media.setSchedule(schedule);

                media.setImageUrl("http://example.com/image.jpg");
                media.setPreviewConfiguration("{\"corners\": []}");
                mediaRepository.save(media);
                this.mediaId = media.getId().toString();
        }

        @Test
        void addMedia_ShouldPersistAndReturnMedia() {
                // Arrange
                MediaRequestModel requestModel = new MediaRequestModel();
                requestModel.setTitle("Integration Test Media");
                requestModel.setMediaOwnerName("Integration Owner");
                requestModel.setMediaLocationId(this.mediaLocationId);
                requestModel.setTypeOfDisplay(TypeOfDisplay.DIGITAL);
                requestModel.setPrice(new BigDecimal("200.00"));
                requestModel.setStatus(Status.ACTIVE);
                requestModel.setDailyImpressions(1000);
                requestModel.setWidth(1920.0);
                requestModel.setHeight(1080.0);
                requestModel.setResolution("1920x1080");
                requestModel.setLoopDuration(15);

                ScheduleModel schedule = new ScheduleModel();
                WeeklyScheduleEntry entry = new WeeklyScheduleEntry();
                entry.setDayOfWeek("Monday");
                entry.setActive(true);
                entry.setStartTime("09:00");
                entry.setEndTime("17:00");
                schedule.setWeeklySchedule(List.of(entry));
                requestModel.setSchedule(schedule);
                requestModel.setImageUrl("http://example.com/new_image.jpg");
                requestModel.setPreviewConfiguration("{\"corners\": []}");

                // Act & Assert
                webTestClient.post()
                                .uri(BASE_URI_MEDIA)
                                .accept(MediaType.APPLICATION_JSON)
                                .contentType(MediaType.APPLICATION_JSON)
                                .headers(headers -> headers.setBearerAuth("mock-token"))
                                .body(BodyInserters.fromValue(requestModel))
                                .exchange()
                                .expectStatus().isCreated()
                                .expectHeader().contentType(MediaType.APPLICATION_JSON)
                                .expectBody()
                                .jsonPath("$.title").isEqualTo("Integration Test Media")
                                .jsonPath("$.id").isNotEmpty();

                assertEquals(2, mediaRepository.count());
        }

        @Test
        void getAllMedia_ShouldReturnAllMedia() {
                // Act & Assert
                webTestClient.get()
                                .uri(BASE_URI_MEDIA)
                                .accept(MediaType.APPLICATION_JSON)
                                .headers(headers -> headers.setBearerAuth("mock-token"))
                                .exchange()
                                .expectStatus().isOk()
                                .expectHeader().contentType(MediaType.APPLICATION_JSON)
                                .expectBody()
                                .jsonPath("$.length()").isEqualTo(1);
        }

        @Test
        void getAllMedia_WithoutAuthentication_ShouldReturnForbidden() {
                // Act & Assert
                webTestClient.get()
                                .uri(BASE_URI_MEDIA)
                                .accept(MediaType.APPLICATION_JSON)
                                .exchange()
                                .expectStatus().isForbidden();
        }

        @Test
        void getMediaById_ShouldReturnOneMedia() {
                // Act & Assert
                webTestClient.get()
                                .uri(BASE_URI_MEDIA + "/{id}", this.mediaId)
                                .accept(MediaType.APPLICATION_JSON)
                                .exchange()
                                .expectStatus().isOk()
                                .expectHeader().contentType(MediaType.APPLICATION_JSON)
                                .expectBody()
                                .jsonPath("$.id").isEqualTo(mediaId)
                                .jsonPath("$.title").isEqualTo("Downtown Digital Board");
        }

        @Test
        void updateMedia_ShouldUpdateAndReturnMedia() {
                MediaRequestModel updateRequest = new MediaRequestModel();
                updateRequest.setTitle("Updated Title");
                updateRequest.setMediaOwnerName("Integration Owner");
                updateRequest.setMediaLocationId(this.mediaLocationId);
                updateRequest.setTypeOfDisplay(TypeOfDisplay.DIGITAL);
                updateRequest.setStatus(Status.ACTIVE);

                ScheduleModel schedule = new ScheduleModel();
                WeeklyScheduleEntry entry = new WeeklyScheduleEntry();
                entry.setDayOfWeek("Monday");
                entry.setActive(true);
                entry.setStartTime("09:00");
                entry.setEndTime("17:00");
                schedule.setWeeklySchedule(List.of(entry));
                updateRequest.setPrice(new BigDecimal("300.00"));
                updateRequest.setDailyImpressions(2000);
                updateRequest.setResolution("1920x1080");
                updateRequest.setLoopDuration(20);
                updateRequest.setSchedule(schedule);
                updateRequest.setImageUrl("http://example.com/updated_image.jpg");
                updateRequest.setPreviewConfiguration("{\"corners\": []}");

                // Act & Assert
                webTestClient.put()
                                .uri(BASE_URI_MEDIA + "/{id}", this.mediaId)
                                .accept(MediaType.APPLICATION_JSON)
                                .contentType(MediaType.APPLICATION_JSON)
                                .headers(headers -> headers.setBearerAuth("mock-token"))
                                .body(BodyInserters.fromValue(updateRequest))
                                .exchange()
                                .expectStatus().isOk()
                                .expectHeader().contentType(MediaType.APPLICATION_JSON)
                                .expectBody()
                                .jsonPath("$.title").isEqualTo("Updated Title");

                Media updatedMedia = mediaRepository.findById(UUID.fromString(this.mediaId)).orElseThrow();
                assertEquals("Updated Title", updatedMedia.getTitle());
                assertEquals(UUID.fromString(BUSINESS_ID), updatedMedia.getBusinessId());
        }

        @Test
        void deleteMedia_ShouldRemoveMedia() {
                // Arrange
                Media media = mediaRepository.findAll().getFirst();
                String mediaIdToDelete = media.getId().toString();

                // Act & Assert
                webTestClient.delete()
                                .uri(BASE_URI_MEDIA + "/{id}", mediaIdToDelete)
                                .header("Authorization", "Bearer mock-token")
                                .exchange()
                                .expectStatus().isNoContent();

                assertEquals(0, mediaRepository.count());
        }

        @Test
        void deleteMedia_WhenInLiveSubscription_ShouldReturnConflictWithReasonAndKeepMedia() {
                givenSubscriptionCovering(UUID.fromString(mediaId), BundleSubscriptionStatus.ACTIVE);

                webTestClient.delete()
                                .uri(BASE_URI_MEDIA + "/{id}", mediaId)
                                .header("Authorization", "Bearer mock-token")
                                .exchange()
                                .expectStatus().isEqualTo(HttpStatus.CONFLICT)
                                .expectBody()
                                .jsonPath("$.code").isEqualTo("MEDIA_IN_LIVE_SUBSCRIPTION")
                                .jsonPath("$.message").isEqualTo(
                                                "This screen is part of an active advertiser subscription and can't be deleted until that subscription ends.");

                assertEquals(Status.ACTIVE, mediaRepository.findById(UUID.fromString(mediaId)).orElseThrow().getStatus());
        }

        @Test
        void deleteMedia_WhenOnlyInEndedSubscriptions_ShouldArchiveKeepItemsAndHideMediaAndLocation() {
                UUID id = UUID.fromString(mediaId);
                givenSubscriptionCovering(id, BundleSubscriptionStatus.CANCELED);
                givenSubscriptionCovering(id, BundleSubscriptionStatus.INCOMPLETE);

                webTestClient.delete()
                                .uri(BASE_URI_MEDIA + "/{id}", mediaId)
                                .header("Authorization", "Bearer mock-token")
                                .exchange()
                                .expectStatus().isNoContent();

                // The row and the frozen billing items stay; the screen is archived.
                assertEquals(Status.ARCHIVED, mediaRepository.findById(id).orElseThrow().getStatus());
                assertEquals(2, bundleSubscriptionItemRepository.count());

                // Owners, admins and the public no longer see it.
                webTestClient.get()
                                .uri(BASE_URI_MEDIA + "/{id}", mediaId)
                                .exchange()
                                .expectStatus().isNotFound();
                webTestClient.get()
                                .uri(BASE_URI_MEDIA)
                                .header("Authorization", "Bearer mock-token")
                                .exchange()
                                .expectStatus().isOk()
                                .expectBody()
                                .jsonPath("$.length()").isEqualTo(0);
                webTestClient.delete()
                                .uri(BASE_URI_MEDIA + "/{id}", mediaId)
                                .header("Authorization", "Bearer mock-token")
                                .exchange()
                                .expectStatus().isNotFound();

                // Its location held only that screen, so the location is hidden too, and deleting
                // it is a harmless no-op instead of the old foreign-key 409.
                Jwt locationJwt = Jwt.withTokenValue("mock-token-locations")
                                .header("alg", "none")
                                .claim("sub", "auth0|65702e81e9661e14ab3aac89")
                                .claim("permissions", List.of("read:media_location", "delete:media_location"))
                                .build();
                when(jwtDecoder.decode("mock-token-locations")).thenReturn(locationJwt);
                webTestClient.get()
                                .uri("/api/v1/media-locations")
                                .header("Authorization", "Bearer mock-token-locations")
                                .exchange()
                                .expectStatus().isOk()
                                .expectBody()
                                .jsonPath("$.length()").isEqualTo(0);
                webTestClient.delete()
                                .uri("/api/v1/media-locations/{id}", mediaLocationId)
                                .header("Authorization", "Bearer mock-token-locations")
                                .exchange()
                                .expectStatus().isNoContent();
                assertEquals(1, mediaLocationRepository.count());
        }

        @Test
        void deleteMediaLocation_WhenInactiveScreenRemains_ShouldReturnConflictWithReason() {
                Media media = mediaRepository.findById(UUID.fromString(mediaId)).orElseThrow();
                media.setStatus(Status.INACTIVE);
                mediaRepository.save(media);
                Jwt locationJwt = Jwt.withTokenValue("mock-token-locations")
                                .header("alg", "none")
                                .claim("sub", "auth0|65702e81e9661e14ab3aac89")
                                .claim("permissions", List.of("delete:media_location"))
                                .build();
                when(jwtDecoder.decode("mock-token-locations")).thenReturn(locationJwt);

                webTestClient.delete()
                                .uri("/api/v1/media-locations/{id}", mediaLocationId)
                                .header("Authorization", "Bearer mock-token-locations")
                                .exchange()
                                .expectStatus().isEqualTo(HttpStatus.CONFLICT)
                                .expectBody()
                                .jsonPath("$.message").isEqualTo(
                                                "Cannot delete media location while screens are still assigned to it. Please delete those screens first.");
        }

        /**
         * A subscription with one frozen item for {@code coveredMediaId}. Its bundle and advertiser
         * are real rows, because on the Flyway-built schema bundle_subscriptions references both,
         * and the item references media, exactly as in prod.
         */
        private void givenSubscriptionCovering(UUID coveredMediaId, BundleSubscriptionStatus status) {
                Bundle bundle = new Bundle();
                bundle.setNameEn("Bundle");
                bundle.setNameFr("Forfait");
                bundle.setBadgeColor("#000000");
                bundle.setRuleType(BundleRuleType.FULL_NETWORK);
                bundleRepository.save(bundle);

                Business advertiser = new Business();
                advertiser.setBusinessId(new BusinessIdentifier(UUID.randomUUID().toString()));
                advertiser.setName("Advertiser");
                advertiser.setOrganizationSize(OrganizationSize.SMALL);
                businessRepository.save(advertiser);

                String subscriptionId = UUID.randomUUID().toString();
                BundleSubscription subscription = new BundleSubscription();
                subscription.setSubscriptionId(subscriptionId);
                subscription.setBundleId(bundle.getBundleId());
                subscription.setAdvertiserBusinessId(advertiser.getBusinessId().getBusinessId());
                subscription.setStripeCheckoutSessionId("cs_" + UUID.randomUUID());
                subscription.setStatus(status);
                subscription.setMonthlyAmount(new BigDecimal("150.00"));
                subscription.setScreenCount(1);
                bundleSubscriptionRepository.save(subscription);

                BundleSubscriptionItem item = new BundleSubscriptionItem();
                item.setSubscriptionId(subscriptionId);
                item.setMediaId(coveredMediaId);
                item.setMediaOwnerBusinessId(BUSINESS_ID);
                item.setMonthlyAmount(new BigDecimal("150.00"));
                bundleSubscriptionItemRepository.save(item);
        }

        @Test
        void patchMediaStatus_WhenInvalidTransition_ShouldReturnConflict() {
                MediaStatusPatchRequestModel request = new MediaStatusPatchRequestModel();
                request.setStatus(Status.PENDING); // seeded media is ACTIVE; ACTIVE->PENDING is disallowed

                webTestClient.patch()
                                .uri(BASE_URI_MEDIA + "/{id}/status", this.mediaId)
                                .accept(MediaType.APPLICATION_JSON)
                                .contentType(MediaType.APPLICATION_JSON)
                                .headers(headers -> headers.setBearerAuth("mock-token"))
                                .body(BodyInserters.fromValue(request))
                                .exchange()
                                .expectStatus().isEqualTo(HttpStatus.CONFLICT)
                                .expectBody()
                                .jsonPath("$.message").isEqualTo("Invalid status transition: ACTIVE -> PENDING");
        }

        @Test
        void patchMediaStatus_WhenRejectedReactivated_ShouldReturnConflict() {
                Media media = mediaRepository.findById(UUID.fromString(this.mediaId)).orElseThrow();
                media.setStatus(Status.REJECTED);
                mediaRepository.save(media);

                MediaStatusPatchRequestModel request = new MediaStatusPatchRequestModel();
                request.setStatus(Status.ACTIVE);

                webTestClient.patch()
                                .uri(BASE_URI_MEDIA + "/{id}/status", this.mediaId)
                                .accept(MediaType.APPLICATION_JSON)
                                .contentType(MediaType.APPLICATION_JSON)
                                .headers(headers -> headers.setBearerAuth("mock-token"))
                                .body(BodyInserters.fromValue(request))
                                .exchange()
                                .expectStatus().isEqualTo(HttpStatus.CONFLICT)
                                .expectBody()
                                .jsonPath("$.message").isEqualTo("Rejected media cannot be re-activated. Please create a new media item instead.");
        }
}
