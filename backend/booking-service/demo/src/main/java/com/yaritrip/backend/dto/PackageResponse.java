package com.yaritrip.backend.dto;

import lombok.*;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@AllArgsConstructor
@Getter
@NoArgsConstructor
public class PackageResponse {

    private UUID id;
    private String title;
    private String location;
    private String fromCity;
    private Integer nights;
    private Integer totalDays;
    private Double rating;
    private Double price;
    private String category;
    private UUID originalPackageId;
    private List<String> features;
    private List<String> highlights;
    private String image;
    private List<String> images;
    private String overview;
    private String description;
    private List<ItineraryDTO> itinerary;
    private List<ActivityDTO> activities;
    private List<HotelDTO> hotels;
    private List<TransferDTO> transfers;
    private Boolean flightIncluded;
    private String airportTransfer;
}
