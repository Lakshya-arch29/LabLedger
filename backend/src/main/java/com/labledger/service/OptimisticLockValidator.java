package com.labledger.service;

import jakarta.persistence.OptimisticLockException;

final class OptimisticLockValidator {

    private OptimisticLockValidator() {
    }

    static void assertVersionMatches(String recordLabel, Long clientVersion, Long currentVersion) {
        if (clientVersion == null) {
            throw new OptimisticLockException(
                    "Version is required to update " + recordLabel + ". Please refresh and try again."
            );
        }
        long expected = currentVersion == null ? 0L : currentVersion;
        if (!clientVersion.equals(expected)) {
            throw new OptimisticLockException(
                    recordLabel + " was modified by another user. Please refresh and try again."
            );
        }
    }
}
