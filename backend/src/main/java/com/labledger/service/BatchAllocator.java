package com.labledger.service;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;
import java.util.Map;

@Component
// allocates sub-batch within a division (3 sub-batches of 7 = 21 per division)
public class BatchAllocator {

    public static final int DIVISION_SIZE = 21;
    public static final int BATCH_SIZE = 7;
    public static final int SUB_BATCHES_PER_DIVISION = DIVISION_SIZE / BATCH_SIZE;
    private static final List<String> DIVISIONS = List.of("A", "B", "C", "D");

    public String normalizeDivision(String division) {
        if (division == null) {
            throw new IllegalArgumentException("Division is required (A, B, C, or D)");
        }
        String normalized = division.trim().toUpperCase(Locale.ROOT);
        if (!DIVISIONS.contains(normalized)) {
            throw new IllegalArgumentException("Invalid division: " + division + ". Must be A, B, C, or D");
        }
        return normalized;
    }

    public List<String> subBatchNamesForDivision(String division) {
        String normalized = normalizeDivision(division);
        return java.util.stream.IntStream.rangeClosed(1, SUB_BATCHES_PER_DIVISION)
                .mapToObj(i -> "COMP-" + normalized + i)
                .toList();
    }

    public String nextAvailableBatchInDivision(String division, Map<String, Long> countByBatchName) {
        String normalized = normalizeDivision(division);
        List<String> subBatches = subBatchNamesForDivision(normalized);
        long totalInDivision = 0;
        for (String batchName : subBatches) {
            totalInDivision += countByBatchName.getOrDefault(batchName, 0L);
        }
        if (totalInDivision >= DIVISION_SIZE) {
            throw new IllegalStateException("Division " + normalized + " is full (max " + DIVISION_SIZE + " students)");
        }
        for (String batchName : subBatches) {
            if (countByBatchName.getOrDefault(batchName, 0L) < BATCH_SIZE) {
                return batchName;
            }
        }
        throw new IllegalStateException("Division " + normalized + " is full (max " + DIVISION_SIZE + " students)");
    }

    public String batchNameFor(int serial) {
        int index = serial - 1;
        int division = index / DIVISION_SIZE;
        if (index < 0 || division >= DIVISIONS.size()) {
            throw new IllegalStateException("No batch available for roll number " + serial);
        }
        int positionInDivision = index % DIVISION_SIZE;
        int batchNo = positionInDivision / BATCH_SIZE + 1;
        return "COMP-" + DIVISIONS.get(division) + batchNo;
    }
}