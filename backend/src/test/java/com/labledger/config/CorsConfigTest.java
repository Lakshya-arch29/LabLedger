package com.labledger.config;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;

class CorsConfigTest {

    @Test
    void parsesCommaSeparatedOriginsAndTrimsWhitespace() {
        CorsConfig config = new CorsConfig(" https://labeledger.app , https://admin.labeledger.app, ");
        assertArrayEquals(
                new String[]{"https://labeledger.app", "https://admin.labeledger.app"},
                config.getAllowedOriginPatterns()
        );
    }

    @Test
    void supportsSingleOrigin() {
        CorsConfig config = new CorsConfig("http://localhost:8443");
        assertArrayEquals(
                new String[]{"http://localhost:8443"},
                config.getAllowedOriginPatterns()
        );
    }
}
