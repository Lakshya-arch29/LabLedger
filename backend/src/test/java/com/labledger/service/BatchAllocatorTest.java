package com.labledger.service;

import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class BatchAllocatorTest {

    private final BatchAllocator allocator = new BatchAllocator();

    @Test
    void constantsReflect21PerDivisionAnd7PerSubBatch() {
        assertEquals(21, BatchAllocator.DIVISION_SIZE);
        assertEquals(7, BatchAllocator.BATCH_SIZE);
        assertEquals(3, BatchAllocator.SUB_BATCHES_PER_DIVISION);
    }

    @Test
    void subBatchNamesForDivisionReturnsThreeSubBatches() {
        assertEquals(List.of("COMP-A1", "COMP-A2", "COMP-A3"), allocator.subBatchNamesForDivision("a"));
        assertEquals(List.of("COMP-D1", "COMP-D2", "COMP-D3"), allocator.subBatchNamesForDivision(" D "));
    }

    @Test
    void nextAvailableBatchInDivisionFillsSequentiallyOf7Each() {
        Map<String, Long> counts = new HashMap<>();
        assertEquals("COMP-B1", allocator.nextAvailableBatchInDivision("B", counts));

        counts.put("COMP-B1", 6L);
        assertEquals("COMP-B1", allocator.nextAvailableBatchInDivision("B", counts));

        counts.put("COMP-B1", 7L);
        assertEquals("COMP-B2", allocator.nextAvailableBatchInDivision("B", counts));

        counts.put("COMP-B2", 7L);
        assertEquals("COMP-B3", allocator.nextAvailableBatchInDivision("B", counts));

        counts.put("COMP-B3", 6L);
        assertEquals("COMP-B3", allocator.nextAvailableBatchInDivision("B", counts));

        counts.put("COMP-B3", 7L);
        assertThrows(IllegalStateException.class, () -> allocator.nextAvailableBatchInDivision("B", counts));
    }

    @Test
    void nextAvailableBatchFillsGapInEarlierSubBatch() {
        Map<String, Long> counts = Map.of(
                "COMP-C1", 6L,
                "COMP-C2", 7L,
                "COMP-C3", 2L
        );
        assertEquals("COMP-C1", allocator.nextAvailableBatchInDivision("C", counts));
    }

    @Test
    void invalidDivisionThrowsIllegalArgumentException() {
        assertThrows(IllegalArgumentException.class, () -> allocator.normalizeDivision("E"));
        assertThrows(IllegalArgumentException.class, () -> allocator.normalizeDivision(""));
        assertThrows(IllegalArgumentException.class, () -> allocator.normalizeDivision(null));
    }

    @Test
    void batchNameForUsesUpdated21And7Limits() {
        assertEquals("COMP-A1", allocator.batchNameFor(1));
        assertEquals("COMP-A1", allocator.batchNameFor(7));
        assertEquals("COMP-A2", allocator.batchNameFor(8));
        assertEquals("COMP-A3", allocator.batchNameFor(21));
        assertEquals("COMP-B1", allocator.batchNameFor(22));
        assertEquals("COMP-D3", allocator.batchNameFor(84));
        assertThrows(IllegalStateException.class, () -> allocator.batchNameFor(85));
    }
}
