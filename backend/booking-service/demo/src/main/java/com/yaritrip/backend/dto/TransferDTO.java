package com.yaritrip.backend.dto;

import lombok.*;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class TransferDTO {
    private String title;
    private String description;
}
