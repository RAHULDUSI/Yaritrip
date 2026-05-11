package com.yaritrip.backend.controller;

import com.yaritrip.backend.dto.BookingRequest;
import com.yaritrip.backend.model.Booking;
import com.yaritrip.backend.model.TravelPackage;
import com.yaritrip.backend.service.BookingService;
import com.yaritrip.backend.repository.TravelPackageRepository;
import com.yaritrip.backend.repository.BookingRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;
import java.util.Map;
import java.util.HashMap;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
@CrossOrigin(origins = {
        "http://localhost:5173",
        "http://192.168.1.20:5173"
}, allowCredentials = "true")
public class BookingController {

    private final BookingService bookingService;
    private final BookingRepository bookingRepository;
    private final TravelPackageRepository travelPackageRepository;

    private String getAuthenticatedEmail(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            log.error("Unauthorized access attempt");
            throw new AccessDeniedException("User not authenticated");
        }
        return authentication.getName();
    }

    @GetMapping
    public ResponseEntity<?> getMyBookings(Authentication authentication) {
        String email = getAuthenticatedEmail(authentication);
        List<com.yaritrip.backend.model.Booking> bookings = bookingService.getMyBookings(email);

        List<Map<String, Object>> result = bookings.stream().map(b -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", b.getId());
            map.put("status", b.getStatus());
            map.put("totalAmount", b.getTotalAmount());
            map.put("date", b.getDate());
            map.put("bookingRef", b.getBookingRef());

            map.put("transactionId", b.getTransactionId());

            com.yaritrip.backend.model.TravelPackage pkg = b.getTravelPackage();
            if (pkg != null) {
                String from = pkg.getFromCity() != null ? pkg.getFromCity().getName() : "Unknown";
                String to = pkg.getToCity() != null ? pkg.getToCity().getName() : "Unknown";
                map.put("packageTitle", from + " to " + to);
                map.put("packageImage", pkg.getBannerImageUrl() != null
                        ? "http://localhost:8082" + pkg.getBannerImageUrl() : "");
                map.put("packageId", pkg.getId());
                map.put("packageNights", pkg.getTotalDays() != null && pkg.getTotalDays() > 0
                        ? pkg.getTotalDays() - 1 : 0);
                map.put("packageRating", pkg.getRating());
                map.put("packagePrice", pkg.getPrice());
            } else {
                map.put("packageTitle", "Package Removed");
                map.put("packageImage", "");
                map.put("packageId", null);
                map.put("packageNights", 0);
                map.put("packageRating", null);
                map.put("packagePrice", null);
            }
            return map;
        }).toList();

        return ResponseEntity.ok(result);
    }

    @PostMapping
    public ResponseEntity<?> createBooking(
            @RequestBody BookingRequest request,
            Authentication authentication) {

        String email = getAuthenticatedEmail(authentication);
        Booking booking = bookingService.createBooking(request, email);

        Map<String, Object> res = new HashMap<>();
        res.put("id", booking.getId());
        res.put("status", booking.getStatus());
        return ResponseEntity.ok(res);
    }

    @Transactional(readOnly = true)
    @GetMapping("/{id}")
    public ResponseEntity<?> getBooking(@PathVariable UUID id) {

        Booking booking = bookingRepository.findByIdWithPackageDetails(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Booking not found"));

        TravelPackage pkg = booking.getTravelPackage();

        // Build booking DTO
        Map<String, Object> bookingMap = new HashMap<>();
        bookingMap.put("id", booking.getId());
        bookingMap.put("status", booking.getStatus());
        bookingMap.put("totalAmount", booking.getTotalAmount());
        bookingMap.put("adultCount", booking.getAdultCount());
        bookingMap.put("childCount", booking.getChildCount());
        bookingMap.put("bookingRef", booking.getBookingRef());

        // Build package DTO
        Map<String, Object> pkgMap = new HashMap<>();
        if (pkg != null) {
            String from = pkg.getFromCity() != null ? pkg.getFromCity().getName() : "Unknown";
            String to = pkg.getToCity() != null ? pkg.getToCity().getName() : "Unknown";
            pkgMap.put("id", pkg.getId());
            pkgMap.put("title", from + " to " + to);
            pkgMap.put("location", to);
            pkgMap.put("price", pkg.getPrice());
            pkgMap.put("category", pkg.getCategory());
            pkgMap.put("nights", pkg.getTotalDays() != null && pkg.getTotalDays() > 0
                    ? pkg.getTotalDays() - 1 : 0);
            pkgMap.put("overview", pkg.getOverview());
            pkgMap.put("rating", pkg.getRating());
            String banner = pkg.getBannerImageUrl();
            pkgMap.put("image", banner != null
                    ? (banner.startsWith("http") ? banner : "http://localhost:8082" + banner)
                    : "");
        }

        Map<String, Object> response = new HashMap<>();
        response.put("booking", bookingMap);
        response.put("travelPackage", pkgMap);

        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/travellers")
    public ResponseEntity<?> updateTravellers(
            @PathVariable UUID id,
            @RequestBody BookingRequest request,
            Authentication authentication) {

        getAuthenticatedEmail(authentication);
        Booking updated = bookingService.updateTravellers(id, request);
        return ResponseEntity.ok(safeBookingDto(updated));
    }

    @PostMapping("/{id}/confirm")
    public ResponseEntity<?> confirmBooking(
            @PathVariable UUID id,
            Authentication authentication) {

        String email = getAuthenticatedEmail(authentication);
        Booking booking = bookingService.confirmBooking(id, email);
        return ResponseEntity.ok(safeBookingDto(booking));
    }

    @PostMapping("/{id}/payment")
    public ResponseEntity<?> createPayment(@PathVariable UUID id) {
        return ResponseEntity.ok(bookingService.createPayment(id));
    }

    @PostMapping("/{id}/payment-success")
    public ResponseEntity<?> paymentSuccess(
            @PathVariable UUID id,
            Authentication authentication) {

        String email = authentication.getName();
        Booking booking = bookingService.confirmBooking(id, email);
        return ResponseEntity.ok(safeBookingDto(booking));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<?> cancelBooking(
            @PathVariable UUID id,
            Authentication authentication) {
        String email = getAuthenticatedEmail(authentication);
        Booking booking = bookingService.cancelBooking(id, email);
        return ResponseEntity.ok(safeBookingDto(booking));
    }

    private Map<String, Object> safeBookingDto(Booking b) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", b.getId());
        map.put("status", b.getStatus());
        map.put("totalAmount", b.getTotalAmount());
        map.put("adultCount", b.getAdultCount());
        map.put("childCount", b.getChildCount());
        map.put("bookingRef", b.getBookingRef());
        map.put("transactionId", b.getTransactionId());
        return map;
    }

}