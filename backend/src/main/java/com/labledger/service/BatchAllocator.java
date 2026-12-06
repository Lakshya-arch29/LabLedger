package com.labledger.service;

import org.springframework.stereotype.Component;

@Component
// allocates batch according to generated roll number
public class BatchAllocator {

    private static final int DIVISION_SIZE = 50;
    private static final int BATCH_SIZE = 17;
    private static final String[] DIVISIONS = {"A", "B", "C", "D"};

    public String batchNameFor(int serial) {
        int index = serial - 1;
        int division = index / DIVISION_SIZE;
        if (index < 0 || division >= DIVISIONS.length) {
            throw new IllegalStateException("No batch available for roll number " + serial);
        }
        int positionInDivision = index % DIVISION_SIZE;
        int batchNo = positionInDivision / BATCH_SIZE + 1;
        return "COMP-" + DIVISIONS[division] + batchNo;
    }
}