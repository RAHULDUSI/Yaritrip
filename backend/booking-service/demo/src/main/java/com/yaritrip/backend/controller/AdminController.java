package com.yaritrip.backend.controller;

import com.yaritrip.backend.dto.UpdatePackageRequest;
import com.yaritrip.backend.model.Booking;
import com.yaritrip.backend.model.TravelPackage;
import com.yaritrip.backend.repository.BookingRepository;
import com.yaritrip.backend.repository.TravelPackageRepository;
import com.yaritrip.backend.service.AdminService;
import com.yaritrip.backend.service.BookingService;
import com.yaritrip.backend.service.UserService;
import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.List;
import java.util.ArrayList;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AdminController {

    private final AdminService adminService;
    private final BookingService bookingService;
    private final UserService userService;
    private final BookingRepository bookingRepository;

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard() {
        return ResponseEntity.ok(adminService.getDashboardStats());
    }

    @GetMapping("/revenue/monthly")
    public ResponseEntity<?> getRevenue() {
        return ResponseEntity.ok(adminService.getMonthlyRevenue());
    }

    @GetMapping("/bookings/destination")
    public ResponseEntity<?> getDestinations() {
        return ResponseEntity.ok(adminService.getBookingsByDestination());
    }

    @GetMapping("/bookings/recent")
    public ResponseEntity<?> getRecentBookings() {
        return ResponseEntity.ok(adminService.getRecentBookings());
    }

    @GetMapping("/users")
    public ResponseEntity<?> getUsers() {
        return ResponseEntity.ok(adminService.getAllUsers());
    }

    @DeleteMapping("/users/{id}")
    public String deleteUser(@PathVariable UUID id) {
        userService.deleteUser(id);
        return "User deleted successfully";
    }

    @GetMapping("/bookings")
    public ResponseEntity<?> getAllBookings() {
        return ResponseEntity.ok(adminService.getAllBookings());
    }

    @PostMapping("/bookings/{id}/refund")
    public ResponseEntity<?> refundBooking(@PathVariable UUID id) {
        Booking refunded = bookingService.refundBooking(id);
        Map<String, Object> result = new HashMap<>();
        result.put("id", refunded.getId());
        result.put("status", refunded.getStatus());
        result.put("bookingRef", refunded.getBookingRef());
        result.put("totalAmount", refunded.getTotalAmount());
        return ResponseEntity.ok(result);
    }

    @Transactional(readOnly = true)
    @GetMapping("/users/{id}/bookings")
    public ResponseEntity<?> getUserBookings(@PathVariable UUID id) {
        List<Booking> bookings = bookingRepository.findRecentByUserId(id);
        List<Map<String, Object>> result = new ArrayList<>();

        for (Booking b : bookings) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", b.getId());
            map.put("bookingRef", b.getBookingRef());
            map.put("status", b.getStatus() != null ? b.getStatus() : "Pending");
            map.put("totalAmount", b.getTotalAmount() != null ? b.getTotalAmount() : 0);
            map.put("date", b.getDate() != null ? b.getDate().toLocalDate().toString() : "N/A");

            String destination = "N/A";
            if (b.getTravelPackage() != null && b.getTravelPackage().getToCity() != null) {
                destination = b.getTravelPackage().getToCity().getName();
            }
            map.put("destination", destination);

            String packageTitle = "Package Removed";
            if (b.getTravelPackage() != null) {
                String from = b.getTravelPackage().getFromCity() != null
                        ? b.getTravelPackage().getFromCity().getName() : "Unknown";
                String to = b.getTravelPackage().getToCity() != null
                        ? b.getTravelPackage().getToCity().getName() : "Unknown";
                packageTitle = from + " to " + to;
            }
            map.put("packageTitle", packageTitle);

            result.add(map);
        }

        return ResponseEntity.ok(result);
    }
}