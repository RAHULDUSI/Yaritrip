package com.yaritrip.backend.client;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PaymentResponse {
    private String orderId;
    private String status;
    private Double amount;
    private String currency;
    private String paymentId;
    private String signature;
    private String publicKey;
}
