package com.yaritrip.backend.controller;

import com.yaritrip.backend.client.PaymentClient;
import com.yaritrip.backend.client.PaymentRequest;
import com.yaritrip.backend.client.PaymentResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Payment Gateway API endpoints.
 *
 * Frontend integration flow:
 * 1. POST /api/payments/create-order  → get orderId + publicKey
 * 2. Frontend opens Razorpay/Stripe checkout with orderId
 * 3. POST /api/payments/verify        → verify payment signature
 * 4. On success → call BookingController to confirm booking
 */
@Slf4j
@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentClient paymentClient;

    /**
     * Create a payment order for the given booking.
     * Returns orderId and publicKey for frontend to initiate payment.
     */
    @PostMapping("/create-order")
    public ResponseEntity<PaymentResponse> createOrder(@RequestBody PaymentRequest request) {

        log.info("Creating payment order for booking: {} amount: {}",
                request.getBookingRef(), request.getAmount());

        PaymentResponse response = paymentClient.createOrder(request);
        response.setPublicKey(paymentClient.getPublicKey());

        return ResponseEntity.ok(response);
    }

    /**
     * Verify payment after frontend receives success callback.
     * Called with orderId, paymentId, and signature from payment gateway.
     */
    @PostMapping("/verify")
    public ResponseEntity<?> verifyPayment(@RequestBody Map<String, String> payload) {

        String orderId = payload.get("orderId");
        String paymentId = payload.get("paymentId");
        String signature = payload.get("signature");

        log.info("Verifying payment - order: {}, payment: {}", orderId, paymentId);

        boolean verified = paymentClient.verifyPayment(orderId, paymentId, signature);

        if (verified) {
            return ResponseEntity.ok(Map.of(
                    "verified", true,
                    "orderId", orderId,
                    "paymentId", paymentId
            ));
        } else {
            return ResponseEntity.badRequest().body(Map.of(
                    "verified", false,
                    "error", "Payment verification failed"
            ));
        }
    }

    /**
     * Process a refund for a completed payment.
     */
    @PostMapping("/refund")
    public ResponseEntity<?> processRefund(@RequestBody Map<String, Object> payload) {

        String paymentId = (String) payload.get("paymentId");
        Double amount = payload.get("amount") != null
                ? ((Number) payload.get("amount")).doubleValue()
                : null;

        if (paymentId == null || amount == null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "paymentId and amount are required"
            ));
        }

        log.info("Processing refund - payment: {}, amount: {}", paymentId, amount);

        boolean refunded = paymentClient.processRefund(paymentId, amount);

        if (refunded) {
            return ResponseEntity.ok(Map.of(
                    "refunded", true,
                    "paymentId", paymentId,
                    "amount", amount
            ));
        } else {
            return ResponseEntity.badRequest().body(Map.of(
                    "refunded", false,
                    "error", "Refund processing failed"
            ));
        }
    }

    /**
     * Get payment gateway public configuration.
     * Frontend uses this to initialize the payment SDK.
     */
    @GetMapping("/config")
    public ResponseEntity<?> getPaymentConfig() {
        return ResponseEntity.ok(Map.of(
                "publicKey", paymentClient.getPublicKey(),
                "currency", "INR"
        ));
    }
}
