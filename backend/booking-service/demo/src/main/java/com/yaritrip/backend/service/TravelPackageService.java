package com.yaritrip.backend.service;

import com.yaritrip.backend.dto.*;
import com.yaritrip.backend.model.*;
import com.yaritrip.backend.repository.ActivityRepository;
import com.yaritrip.backend.repository.CityRepository;
import com.yaritrip.backend.repository.TravelPackageRepository;
import com.yaritrip.backend.repository.PackageImageRepository;
import com.yaritrip.backend.repository.ItineraryRepository;
import com.yaritrip.backend.repository.HotelRepository;
import com.yaritrip.backend.repository.TransferRepository;

import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
public class TravelPackageService {

        private final TravelPackageRepository travelPackageRepository;
        private final CityRepository cityRepository;
        private final ActivityRepository activityRepository;
        private final PackageImageRepository packageImageRepository;
        private final ItineraryRepository itineraryRepository;
        private final HotelRepository hotelRepository;
        private final TransferRepository transferRepository;

        // private final ItineraryRepository itineraryRepository;
        // ===========================
        // 🔥 CREATE PACKAGE
        // ===========================
        @Transactional
        public TravelPackage createPackage(CreatePackageRequest request) {

                // RESOLVE TO CITY: prefer toCityName, fall back to location
                String toCityName = request.getToCityName() != null && !request.getToCityName().isBlank()
                                ? request.getToCityName()
                                : request.getLocation();

                City toCity = cityRepository.findByNameIgnoreCase(toCityName)
                                .orElseGet(() -> {
                                        City newCity = City.builder()
                                                        .name(toCityName)
                                                        .code(toCityName.substring(0, Math.min(3, toCityName.length()))
                                                                        .toUpperCase())
                                                        .country("India")
                                                        .build();
                                        return cityRepository.save(newCity);
                                });

                // RESOLVE FROM CITY: prefer fromCityName, fall back to Hyderabad
                String fromCityName = request.getFromCityName() != null && !request.getFromCityName().isBlank()
                                ? request.getFromCityName()
                                : "Hyderabad";

                City fromCity = cityRepository.findByNameIgnoreCase(fromCityName)
                                .orElseGet(() -> {
                                        City newCity = City.builder()
                                                        .name(fromCityName)
                                                        .code(fromCityName
                                                                        .substring(0,
                                                                                        Math.min(3,
                                                                                                        fromCityName.length()))
                                                                        .toUpperCase())
                                                        .country("India")
                                                        .build();
                                        return cityRepository.save(newCity);
                                });

                // BUILD PACKAGE — use ArrayList for all collections so cascade works
                TravelPackage pkg = TravelPackage.builder()
                                .fromCity(fromCity)
                                .toCity(toCity)
                                .departureDate(LocalDate.now().plusDays(2))
                                .totalRooms(10)
                                .guestsPerRoom(2)
                                .totalDays(request.getTotalDays())
                                .category(request.getCategory())
                                .overview(request.getOverview())
                                .price(request.getPrice())
                                .rating(4.5)
                                .images(new ArrayList<>())
                                .itineraries(new ArrayList<>())
                                .activities(new ArrayList<>())
                                .hotels(new ArrayList<>())
                                .transfers(new ArrayList<>())
                                .build();

                // ADD ITINERARY to parent collection (cascade will save)
                if (request.getItinerary() != null) {
                        for (ItineraryDTO dto : request.getItinerary()) {
                                Itinerary it = Itinerary.builder()
                                                .dayNumber(dto.getDayNumber())
                                                .title(dto.getTitle())
                                                .description(dto.getDescription())
                                                .travelPackage(pkg)
                                                .build();
                                pkg.getItineraries().add(it);
                        }
                }

                // ADD ACTIVITIES to parent collection
                if (request.getActivities() != null) {
                        for (ActivityDTO dto : request.getActivities()) {
                                Activity act = Activity.builder()
                                                .name(dto.getName())
                                                .description(dto.getDescription())
                                                .price(dto.getPrice())
                                                .travelPackage(pkg)
                                                .build();
                                pkg.getActivities().add(act);
                        }
                }

                // ADD HOTELS to parent collection
                if (request.getHotels() != null) {
                        for (HotelDTO dto : request.getHotels()) {
                                Hotel hotel = Hotel.builder()
                                                .name(dto.getName())
                                                .roomType(dto.getRoomType())
                                                .nights(dto.getNights())
                                                .starRating(dto.getStarRating())
                                                .travelPackage(pkg)
                                                .build();
                                pkg.getHotels().add(hotel);
                        }
                }

                // ADD TRANSFERS to parent collection
                if (request.getTransfers() != null) {
                        for (TransferDTO dto : request.getTransfers()) {
                                Transfer transfer = Transfer.builder()
                                                .title(dto.getTitle())
                                                .description(dto.getDescription())
                                                .travelPackage(pkg)
                                                .build();
                                pkg.getTransfers().add(transfer);
                        }
                }

                // Single save — cascade persists ALL children, and collections stay initialized
                return travelPackageRepository.save(pkg);
        }

        // ===========================
        // 🔥 UPDATE PACKAGE (FULL SYNC FIX)
        // ===========================
        @Transactional
        public TravelPackage updatePackage(UUID id, UpdatePackageRequest req) {

                TravelPackage pkg = travelPackageRepository.findByIdWithImages(id)
                                .orElseThrow(() -> new RuntimeException("Package not found"));

                // Force-initialize ALL lazy collections before clearing (prevent LazyInit)
                if (pkg.getImages() == null) pkg.setImages(new ArrayList<>());
                else pkg.getImages().size();
                if (pkg.getItineraries() == null) pkg.setItineraries(new ArrayList<>());
                else pkg.getItineraries().size();
                if (pkg.getActivities() == null) pkg.setActivities(new ArrayList<>());
                else pkg.getActivities().size();
                if (pkg.getHotels() == null) pkg.setHotels(new ArrayList<>());
                else pkg.getHotels().size();
                if (pkg.getTransfers() == null) pkg.setTransfers(new ArrayList<>());
                else pkg.getTransfers().size();

                pkg.setPrice(req.getPrice());
                pkg.setTotalDays(req.getTotalDays());
                pkg.setCategory(req.getCategory());
                pkg.setOverview(req.getOverview());
                pkg.setRating(req.getRating());

                // ITINERARY RESET
                pkg.getItineraries().clear();

                if (req.getItinerary() != null) {
                        for (ItineraryDTO dto : req.getItinerary()) {
                                Itinerary it = new Itinerary();
                                it.setDayNumber(dto.getDayNumber());
                                it.setTitle(dto.getTitle());
                                it.setDescription(dto.getDescription());
                                it.setTravelPackage(pkg);
                                pkg.getItineraries().add(it);
                        }
                }

                // ACTIVITIES RESET
                pkg.getActivities().clear();

                if (req.getActivities() != null) {
                        for (ActivityDTO dto : req.getActivities()) {
                                Activity act = new Activity();
                                act.setName(dto.getName());
                                act.setDescription(dto.getDescription());
                                act.setPrice(dto.getPrice());
                                act.setTravelPackage(pkg);
                                pkg.getActivities().add(act);
                        }
                }

                // HOTELS RESET
                pkg.getHotels().clear();

                if (req.getHotels() != null) {
                        for (HotelDTO dto : req.getHotels()) {
                                Hotel hotel = new Hotel();
                                hotel.setName(dto.getName());
                                hotel.setRoomType(dto.getRoomType());
                                hotel.setNights(dto.getNights());
                                hotel.setStarRating(dto.getStarRating());
                                hotel.setTravelPackage(pkg);
                                pkg.getHotels().add(hotel);
                        }
                }

                // TRANSFERS RESET
                pkg.getTransfers().clear();

                if (req.getTransfers() != null) {
                        for (TransferDTO dto : req.getTransfers()) {
                                Transfer transfer = new Transfer();
                                transfer.setTitle(dto.getTitle());
                                transfer.setDescription(dto.getDescription());
                                transfer.setTravelPackage(pkg);
                                pkg.getTransfers().add(transfer);
                        }
                }

                return travelPackageRepository.save(pkg);
        }

        // ===========================
        // 🔥 SEARCH (FIXED)
        // ===========================
        public List<TravelPackage> searchPackages(
                        String from,
                        String to,
                        LocalDate date,
                        int rooms,
                        int guests) {

                return travelPackageRepository.searchByCityNames(
                                from,
                                to,
                                date,
                                rooms,
                                guests);
        }

        // ===========================
        // IMAGE UPLOAD
        // ===========================
        @Transactional
        public String uploadImage(UUID id, MultipartFile file) {
                try {
                        TravelPackage pkg = travelPackageRepository.findByIdWithImages(id)
                                        .orElseThrow(() -> new RuntimeException("Package not found"));

                        String uploadDir = "uploads/";
                        File dir = new File(uploadDir);
                        if (!dir.exists())
                                dir.mkdirs();

                        String fileName = UUID.randomUUID() + "_" + file.getOriginalFilename();
                        Path path = Paths.get(uploadDir + fileName);
                        Files.write(path, file.getBytes());

                        String url = "/uploads/" + fileName;

                        PackageImage img = PackageImage.builder()
                                        .imageUrl(url)
                                        .travelPackage(pkg)
                                        .build();

                        packageImageRepository.save(img);

                        if (pkg.getBannerImageUrl() == null || pkg.getBannerImageUrl().isEmpty()) {
                                pkg.setBannerImageUrl(url);
                                travelPackageRepository.save(pkg);
                        }

                        return url;

                } catch (Exception e) {
                        throw new RuntimeException("Image upload failed: " + e.getMessage(), e);
                }
        }

        // ===========================
        // 🔥 AUTO CITY CREATION
        // ===========================
        private City getOrCreateCity(String name) {

                return cityRepository.findByNameIgnoreCase(name)
                                .orElseGet(() -> {
                                        City city = new City();

                                        city.setName(name);

                                        String code = name.substring(0, Math.min(3, name.length())).toUpperCase();
                                        city.setCode(code);

                                        city.setCountry("India");

                                        return cityRepository.save(city);
                                });
        }
}