package com.labledger.exception;

public class SessionModificationNotAllowedException extends RuntimeException {
    public SessionModificationNotAllowedException(String message) {
        super(message);
    }
}
