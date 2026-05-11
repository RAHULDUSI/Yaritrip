package com.yaritrip.backend.controller;

import com.yaritrip.backend.model.TravelPackage;
import com.yaritrip.backend.repository.TravelPackageRepository;
import com.yaritrip.backend.dto.ActivityDTO;
import com.yaritrip.backend.dto.ItineraryDTO;
import com.yaritrip.backend.dto.PackageResponse;
import com.yaritrip.backend.service.PackageImageService;
import com.yaritrip.backend.service.TravelPackageService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.Collections;
import java.util.Comparator;
import com.yaritrip.backend.dto.HotelDTO;
import com.yaritrip.backend.dto.TransferDTO;

@Slf4j
@RestController
@RequestMapping("/api/packages")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class TravelPackageController {

    private final TravelPackageRepository repository;
    private final PackageImageService imageService;
    private final TravelPackageService packageService;

    /* ================= GET ALL PACKAGES ================= */
    @GetMapping
    public ResponseEntity<List<PackageResponse>> getAllPackages() {

        // ✅ FIX: FETCH WITH CITIES
        List<TravelPackage> packages = repository.findAllWithCities();

        List<PackageResponse> response = packages.stream().map(pkg -> {

            String fromCity = pkg.getFromCity() != null ? pkg.getFromCity().getName() : "Unknown";
            String toCity = pkg.getToCity() != null ? pkg.getToCity().getName() : "Unknown";

            List<String> images;
            try {
                images = imageService.getImagesForDestination(toCity);
            } catch (Exception e) {
                log.error("Error fetching images for {}", toCity, e);
                images = Collections.emptyList();
            }

            String bannerUrl = pkg.getBannerImageUrl() != null
                    ? (pkg.getBannerImageUrl().startsWith("http")
                            ? pkg.getBannerImageUrl()
                            : "http://localhost:8082" + pkg.getBannerImageUrl())
                    : "";

            return PackageResponse.builder()
                    .id(pkg.getId())
                    .title(fromCity + " to " + toCity)
                    .location(toCity)
                    .nights(pkg.getTotalDays())
                    .price(pkg.getPrice())
                    .rating(pkg.getRating() != null ? pkg.getRating() : 4.5)
                    .image(bannerUrl)
                    .images(bannerUrl.isEmpty() && images.isEmpty()
                            ? List.of()
                            : images.isEmpty() ? List.of(bannerUrl) : images)
                    .overview(pkg.getOverview())
                    .build();

        }).toList();

        return ResponseEntity.ok(response);
    }

    /* ================= GET PACKAGE BY ID ================= */
    @Transactional(readOnly = true)
    @GetMapping("/{id}")
    public ResponseEntity<PackageResponse> getPackageById(@PathVariable UUID id) {

        // ✅ FIX: FETCH FULL DETAILS
        TravelPackage pkg = repository.findByIdWithImages(id)
                .orElseThrow(() -> new RuntimeException("Package not found"));

        String fromCity = pkg.getFromCity() != null ? pkg.getFromCity().getName() : "Unknown";
        String toCity = pkg.getToCity() != null ? pkg.getToCity().getName() : "Unknown";

        PackageResponse response = new PackageResponse();

        response.setId(pkg.getId());
        response.setTitle(fromCity + " to " + toCity);
        response.setLocation(toCity);
        response.setNights(pkg.getTotalDays() != null && pkg.getTotalDays() > 0 ? pkg.getTotalDays() - 1 : 0);
        response.setPrice(pkg.getPrice());
        response.setRating(pkg.getRating());
        response.setOverview(pkg.getOverview());

        response.setImage(
                pkg.getBannerImageUrl() != null
                        ? "http://localhost:8082" + pkg.getBannerImageUrl()
                        : "");

        List<String> entityImages = pkg.getImages() != null
                ? pkg.getImages().stream()
                        .map(img -> img.getImageUrl().startsWith("http")
                                ? img.getImageUrl()
                                : "http://localhost:8082" + img.getImageUrl())
                        .toList()
                : List.of();

        if (!entityImages.isEmpty()) {
            response.setImages(entityImages);
        } else {
            List<String> fsImages;
            try {
                fsImages = imageService.getImagesForDestination(toCity);
            } catch (Exception e) {
                log.error("Error fetching images for {}", toCity, e);
                fsImages = Collections.emptyList();
            }
            response.setImages(fsImages);
        }

        response.setFromCity(fromCity);
        response.setTotalDays(pkg.getTotalDays());
        response.setDescription(pkg.getOverview()); // description fallback to overview

        // ITINERARY — force-initialize lazy collection
        if (pkg.getItineraries() != null && !pkg.getItineraries().isEmpty()) {
            response.setItinerary(
                    pkg.getItineraries().stream()
                            .sorted(Comparator.comparingInt(i -> i.getDayNumber()))
                            .map(i -> new ItineraryDTO(
                                    i.getDayNumber(),
                                    i.getTitle(),
                                    i.getDescription()))
                            .toList());
        }

        // ACTIVITIES — force-initialize lazy collection
        if (pkg.getActivities() != null && !pkg.getActivities().isEmpty()) {
            response.setActivities(
                    pkg.getActivities().stream().map(a -> ActivityDTO.builder()
                            .id(a.getId() != null ? a.getId().toString() : null)
                            .name(a.getName())
                            .description(a.getDescription())
                            .price(a.getPrice())
                            .build()).toList());
        }

        // HOTELS — force-initialize lazy collection
        if (pkg.getHotels() != null && !pkg.getHotels().isEmpty()) {
            response.setHotels(
                    pkg.getHotels().stream().map(h -> HotelDTO.builder()
                            .name(h.getName())
                            .roomType(h.getRoomType())
                            .nights(h.getNights())
                            .starRating(h.getStarRating())
                            .build()).toList());
        }

        // TRANSFERS — force-initialize lazy collection
        if (pkg.getTransfers() != null && !pkg.getTransfers().isEmpty()) {
            response.setTransfers(
                    pkg.getTransfers().stream().map(t -> TransferDTO.builder()
                            .title(t.getTitle())
                            .description(t.getDescription())
                            .build()).toList());
        }

        return ResponseEntity.ok(response);
    }

}