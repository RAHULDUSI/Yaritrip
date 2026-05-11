package com.yaritrip.backend.controller;

import com.yaritrip.backend.model.City;
import com.yaritrip.backend.model.TravelPackage;
import com.yaritrip.backend.repository.CityRepository;
import com.yaritrip.backend.repository.TravelPackageRepository;
import com.yaritrip.backend.dto.PackageResponse;
import com.yaritrip.backend.dto.ItineraryDTO;
import com.yaritrip.backend.dto.ActivityDTO;
import com.yaritrip.backend.service.PackageImageService;
import com.yaritrip.backend.service.TravelPackageService;

import lombok.RequiredArgsConstructor;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/packages")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class SearchController {

        private final CityRepository cityRepository;
        private final TravelPackageRepository travelPackageRepository;
        private final TravelPackageService service;
        private final PackageImageService imageService;

        // ✅ GET ALL CITIES
        @GetMapping("/cities")
        public List<City> getCities() {
                return cityRepository.findAll();
        }

        // ✅ GET DESTINATIONS
        @GetMapping("/destinations")
        public List<City> getDestinations(@RequestParam UUID fromCityId) {
                return travelPackageRepository.findDestinationsByFromCity(fromCityId);
        }

        // ✅ SEARCH PACKAGES (from + to are city codes or names)
        @Transactional(readOnly = true)
        @GetMapping("/search")
        public List<PackageResponse> searchPackages(
                        @RequestParam String from,
                        @RequestParam String to) {

                List<TravelPackage> packages = travelPackageRepository.searchByCityCodesOrNames(from, to);

                return buildResponseList(packages);
        }

        // ✅ BY DESTINATION (only to-city provided)
        @Transactional(readOnly = true)
        @GetMapping("/by-destination")
        public List<PackageResponse> getByDestination(@RequestParam String to) {

                List<TravelPackage> packages = travelPackageRepository.findByDestinationCodesOrNames(to);

                return buildResponseList(packages);
        }

        // ================= SHARED RESPONSE BUILDER =================
        private List<PackageResponse> buildResponseList(List<TravelPackage> packages) {

                return packages.stream()
                                .collect(Collectors.toMap(
                                                TravelPackage::getId,
                                                pkg -> pkg,
                                                (existing, duplicate) -> existing))
                                .values()
                                .stream()
                                .map(pkg -> {

                                        String toCity = pkg.getToCity() != null
                                                        ? pkg.getToCity().getName()
                                                        : "Unknown";

                                        String fromCity = pkg.getFromCity() != null
                                                        ? pkg.getFromCity().getName()
                                                        : "Unknown";

                                        List<String> images = Optional.ofNullable(
                                                        imageService.getImagesForDestination(toCity))
                                                        .orElse(Collections.emptyList());

                                        String bannerUrl = pkg.getBannerImageUrl() != null
                                                        ? (pkg.getBannerImageUrl().startsWith("http")
                                                                        ? pkg.getBannerImageUrl()
                                                                        : "http://localhost:8082"
                                                                                        + pkg.getBannerImageUrl())
                                                        : "";

                                        String imageUrl = !bannerUrl.isEmpty() ? bannerUrl
                                                        : (!images.isEmpty() ? images.get(0) : "");

                                        double price = Optional.ofNullable(pkg.getPrice()).orElse(0.0);

                                        int nights = pkg.getTotalDays() != null
                                                        ? Math.max(pkg.getTotalDays() - 1, 0)
                                                        : 0;

                                        List<ItineraryDTO> itinerary = Optional.ofNullable(pkg.getItineraries())
                                                        .orElse(Collections.emptyList())
                                                        .stream()
                                                        .sorted(Comparator.comparingInt(i -> i.getDayNumber()))
                                                        .map(i -> ItineraryDTO.builder()
                                                                        .dayNumber(i.getDayNumber())
                                                                        .title(i.getTitle() != null
                                                                                        ? i.getTitle()
                                                                                        : "Day " + i.getDayNumber())
                                                                        .description(i.getDescription() != null
                                                                                        ? i.getDescription()
                                                                                        : "")
                                                                        .build())
                                                        .collect(Collectors.toList());

                                        List<ActivityDTO> activities = Optional.ofNullable(pkg.getActivities())
                                                        .orElse(Collections.emptyList())
                                                        .stream()
                                                        .map(a -> ActivityDTO.builder()
                                                                        .name(a.getName())
                                                                        .description(a.getDescription())
                                                                        .price(a.getPrice() != null ? a.getPrice()
                                                                                        : 0.0)
                                                                        .build())
                                                        .collect(Collectors.toList());

                                        return PackageResponse.builder()
                                                        .id(pkg.getId())
                                                        .title(fromCity + " to " + toCity)
                                                        .location(toCity)
                                                        .nights(nights)
                                                        .price(price)
                                                        .category(pkg.getCategory())
                                                        .rating(Optional.ofNullable(pkg.getRating()).orElse(4.5))
                                                        .image(imageUrl)
                                                        .images(!bannerUrl.isEmpty()
                                                                        ? (images.isEmpty() ? List.of(bannerUrl)
                                                                                        : images)
                                                                        : (images.isEmpty()
                                                                                        ? List.of()
                                                                                        : images))
                                                        .overview(pkg.getOverview())
                                                        .itinerary(itinerary)
                                                        .activities(activities)
                                                        .build();
                                })
                                .sorted(Comparator.comparingDouble(PackageResponse::getPrice))
                                .collect(Collectors.toList());
        }
}
