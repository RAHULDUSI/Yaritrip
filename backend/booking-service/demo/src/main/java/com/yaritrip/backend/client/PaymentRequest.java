package com.yaritrip.backend.client;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PaymentRequest {
    private String bookingId;
    private String bookingRef;
    private double amount;
    private String currency = "INR";
    private String customerEmail;
    private String customerName;
    private String customerPhone;
    private String description;
}
