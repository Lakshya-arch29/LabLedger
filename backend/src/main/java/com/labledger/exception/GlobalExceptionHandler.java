package com.labledger.exception;

import com.labledger.dto.ApiErrorResponseDto;
import com.labledger.dto.FieldErrorDto;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.LocalDateTime;
import java.util.List;

@RestControllerAdvice
public class GlobalExceptionHandler {

 @ExceptionHandler(ResourceNotFoundException.class)
 public ResponseEntity<String> notFound(ResourceNotFoundException r) {
     return ResponseEntity.status(HttpStatus.NOT_FOUND).body(r.getMessage());
 }

    @ExceptionHandler(DuplicateResourceException.class)
    public ResponseEntity<String> duplicateBody(DuplicateResourceException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
    }
    @ExceptionHandler(UserNotFoundException.class)
    public ResponseEntity<String> usernotFound(UserNotFoundException u) {
     return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(u.getMessage());
    }
    // this exception calls when,  a field validation fails
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponseDto> handleValidation(
            MethodArgumentNotValidException ex,
            HttpServletRequest request) {

        List<FieldErrorDto> fieldErrors =
                ex.getBindingResult()
                        .getFieldErrors()
                        .stream()
                        .map(error -> FieldErrorDto.builder()
                                .field(error.getField())
                                .rejectedValue(
                                        error.getRejectedValue() == null
                                                ? null
                                                : String.valueOf(error.getRejectedValue())
                                )
                                .message(error.getDefaultMessage())
                                .build())
                        .toList();

        ApiErrorResponseDto response = ApiErrorResponseDto.builder()
                .timestamp(LocalDateTime.now())
                .status(HttpStatus.BAD_REQUEST.value())
                .error(HttpStatus.BAD_REQUEST.getReasonPhrase())
                .message("Validation failed")
                .path(request.getRequestURI())
                .fieldErrors(fieldErrors)
                .build();

        return ResponseEntity.badRequest().body(response);
    }
}