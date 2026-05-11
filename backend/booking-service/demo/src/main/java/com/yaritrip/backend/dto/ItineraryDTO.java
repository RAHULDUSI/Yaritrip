package com.yaritrip.backend.dto;

import lombok.*;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class ItineraryDTO {

    private int dayNumber;
    private String title; // ✅ ADD THIS
    private String description;
}