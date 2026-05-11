package com.yaritrip.backend.service;

import com.yaritrip.backend.client.PaymentClient;
import com.yaritrip.backend.client.PaymentRequest;
import com.yaritrip.backend.client.PaymentResponse;
import com.yaritrip.backend.dto.BookingRequest;
import com.yaritrip.backend.model.Booking;
import com.yaritrip.backend.model.TravelPackage;
import com.yaritrip.backend.model.TravellerDetails;
import com.yaritrip.backend.model.User;
import com.yaritrip.backend.repository.BookingRepository;
import com.yaritrip.backend.repository.TravelPackageRepository;
import com.yaritrip.backend.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final TravelPackageRepository travelPackageRepository;

    private final WalletService walletService;
    private final NotificationService notificationService;
    private final PaymentClient paymentClient;

    // ================= CREATE BOOKING =================
    public Booking createBooking(BookingRequest request, String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Booking booking = Booking.builder()
                .travelPackage(travelPackageRepository.findById(request.getPackageId())
                        .orElseThrow(() -> new RuntimeException("Package not found")))
                .adultCount(0)
                .childCount(0)
                .totalAmount(0.0)
                .status("CREATED")
                .user(user)
                .build();

        return bookingRepository.save(booking);
    }

    // ================= CONFIRM BOOKING =================
    public Booking confirmBooking(UUID bookingId, String email) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Booking not found"));

        booking.setStatus("CONFIRMED");

        // ✅ ADD THESE
        booking.setBookingRef(generateBookingRef());
        booking.setTransactionId(generateTransactionId());

        Booking updated = bookingRepository.save(booking);

        walletService.rewardBooking(email);
        notificationService.sendBookingConfirmation(email, booking.getBookingRef());

        return updated;
    }

    // ================= GET BOOKING =================
    public Booking getBookingById(UUID id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Booking not found"));
    }

    // ================= GET MY BOOKINGS =================
    public List<Booking> getMyBookings(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        return bookingRepository.findByUserIdWithPackage(user.getId());
    }

    // ================= UPDATE TRAVELLERS =================
    public Booking updateTravellers(UUID id, BookingRequest request) {

        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Booking not found"));

        if (request.getTravellers() == null || request.getTravellers().isEmpty()) {
            throw new RuntimeException("No travellers provided");
        }

        TravelPackage pkg = travelPackageRepository.findById(booking.getTravelPackage().getId())
                .orElseThrow(() -> new RuntimeException("Package not found"));

        double basePrice = pkg.getPrice() != null ? pkg.getPrice() : 0.0;

        List<TravellerDetails> travellers = request.getTravellers()
                .stream()
                .map(t -> TravellerDetails.builder()
                        .name(t.getName())
                        .email(t.getEmail())
                        .mobile(t.getMobile())
                        .age(t.getAge())
                        .gender(t.getGender())
                        .passport(t.getPassport())
                        .type(t.getType())
                        .booking(booking)
                        .build())
                .toList();

        long adultCount = travellers.stream()
                .filter(t -> "ADULT".equalsIgnoreCase(t.getType()))
                .count();

        long childCount = travellers.stream()
                .filter(t -> "CHILD".equalsIgnoreCase(t.getType()))
                .count();

        double adultTotal = adultCount * basePrice;
        double childTotal = childCount * (basePrice * 0.75);
        double totalAmount = adultTotal + childTotal;

        if (booking.getTravellers() != null) {
            booking.getTravellers().clear();
        }

        booking.setTravellers(travellers);
        booking.setAdultCount((int) adultCount);
        booking.setChildCount((int) childCount);
        booking.setTotalAmount(totalAmount);

        return bookingRepository.save(booking);
    }

    // ================= PAYMENT =================
    public PaymentResponse createPayment(UUID bookingId) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if (booking.getTotalAmount() <= 0) {
            throw new RuntimeException("Invalid booking amount");
        }

        PaymentRequest request = new PaymentRequest();
        request.setBookingId(bookingId.toString());
        request.setAmount(booking.getTotalAmount());

        PaymentResponse response;

        try {
            response = paymentClient.createOrder(request);
        } catch (Exception e) {
            response = new PaymentResponse();
            response.setOrderId("DEMO_ORDER_" + bookingId);
            response.setStatus("CREATED");
        }

        booking.setStatus("PAYMENT_PENDING");
        bookingRepository.save(booking);

        return response;
    }

    // ================= CANCEL BOOKING =================
    public Booking cancelBooking(UUID bookingId, String email) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Booking not found"));

        if (!"CONFIRMED".equals(booking.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only confirmed bookings can be cancelled");
        }

        booking.setStatus("CANCELLED");
        return bookingRepository.save(booking);
    }

    // ================= REFUND BOOKING =================
    public Booking refundBooking(UUID bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Booking not found"));

        if (!"CONFIRMED".equals(booking.getStatus()) && !"CANCELLED".equals(booking.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only confirmed or cancelled bookings can be refunded");
        }

        booking.setStatus("REFUNDED");
        return bookingRepository.save(booking);
    }

    // ================= HELPERS =================
    private String generateBookingRef() {
        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        StringBuilder code = new StringBuilder("YARI-");
        java.util.Random rng = new java.security.SecureRandom();
        for (int i = 0; i < 8; i++) {
            code.append(chars.charAt(rng.nextInt(chars.length())));
        }
        return code.toString();
    }

    private String generateTransactionId() {
        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        StringBuilder code = new StringBuilder("YARI-TXN-");
        java.util.Random rng = new java.security.SecureRandom();
        for (int i = 0; i < 8; i++) {
            code.append(chars.charAt(rng.nextInt(chars.length())));
        }
        return code.toString();
    }
}