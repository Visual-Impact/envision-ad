package com.envisionad.webservice.utils;

import com.envisionad.webservice.config.BaseIntegrationTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.HttpStatus;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(OutputCaptureExtension.class)
class GlobalControllerHandlerIntegrationTest extends BaseIntegrationTest {

    @Test
    void unknownPath_returns404AndLogsOneWarnLineWithoutStackTrace(CapturedOutput output) {
        webTestClient.get().uri("/api/.env")
                .exchange()
                .expectStatus().isNotFound()
                .expectBody()
                .jsonPath("$.httpStatus").isEqualTo("NOT_FOUND")
                .jsonPath("$.timestamp").exists();

        assertThat(output.getOut())
                .contains("WARN")
                .contains("No route for GET /api/.env")
                .doesNotContain("Unhandled exception")
                .doesNotContain("NoResourceFoundException");
    }

    @Test
    void unexpectedException_stillLogsAtErrorWithStackTrace(CapturedOutput output) {
        HttpErrorInfo body = new GlobalControllerHandler()
                .handleUnexpectedException(new IllegalStateException("boom"));

        assertThat(body.getHttpStatus()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(output.getOut())
                .contains("ERROR")
                .contains("Unhandled exception")
                .contains("java.lang.IllegalStateException: boom");
    }
}
