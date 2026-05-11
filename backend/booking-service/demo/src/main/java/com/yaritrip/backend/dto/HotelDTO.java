package com.yaritrip.backend.dto;

import lombok.*;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class HotelDTO {
    private String name;
    private String roomType;
    private int nights;
    private int starRating;
}
