package com.labledger.service;

import jakarta.persistence.OptimisticLockException;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class OptimisticLockValidatorTest {

    @Test
    void allowsMatchingVersion() {
        assertDoesNotThrow(() -> OptimisticLockValidator.assertVersionMatches("Mark", 0L, 0L));
        assertDoesNotThrow(() -> OptimisticLockValidator.assertVersionMatches("Mark", 3L, 3L));
    }

    @Test
    void rejectsNullVersionStrictly() {
        OptimisticLockException ex = assertThrows(
                OptimisticLockException.class,
                () -> OptimisticLockValidator.assertVersionMatches("Experiment #1", null, 0L)
        );
        assertTrue(ex.getMessage().contains("Version is required"));
    }

    @Test
    void rejectsMismatchedVersion() {
        OptimisticLockException ex = assertThrows(
                OptimisticLockException.class,
                () -> OptimisticLockValidator.assertVersionMatches("Experiment #1", 0L, 1L)
        );
        assertTrue(ex.getMessage().contains("modified by another user"));
    }
}
