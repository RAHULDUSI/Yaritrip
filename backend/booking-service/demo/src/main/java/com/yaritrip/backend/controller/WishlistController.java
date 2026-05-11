package com.yaritrip.backend.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import lombok.RequiredArgsConstructor;
import com.yaritrip.backend.service.WishlistService;
import com.yaritrip.backend.model.TravelPackage;
import org.springframework.security.core.Authentication;

import java.util.UUID;
import java.util.List;
import java.util.Map;
import java.util.HashMap;

@RestController
@RequestMapping("/api/wishlist")
@RequiredArgsConstructor
public class WishlistController {

    private final WishlistService wishlistService;

    @GetMapping
    public ResponseEntity<?> getWishlist(Authentication authentication) {

        if (authentication == null) {
            return ResponseEntity.status(401).body("Unauthorized");
        }

        String email = authentication.getName();

        List<TravelPackage> packages = wishlistService.getWishlistByEmail(email);

        List<Map<String, Object>> result = packages.stream().map(pkg -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", pkg.getId());
            String from = pkg.getFromCity() != null ? pkg.getFromCity().getName() : "Unknown";
            String to = pkg.getToCity() != null ? pkg.getToCity().getName() : "Unknown";
            map.put("title", from + " to " + to);
            map.put("location", to);
            map.put("price", pkg.getPrice());
            map.put("rating", pkg.getRating());
            map.put("image", pkg.getBannerImageUrl() != null
                    ? "http://localhost:8082" + pkg.getBannerImageUrl() : "");
            return map;
        }).toList();

        return ResponseEntity.ok(result);
    }

    @PostMapping("/{packageId}")
    public ResponseEntity<?> add(@PathVariable UUID packageId,
            Authentication authentication) {

        String email = authentication.getName();

        wishlistService.addToWishlistByEmail(email, packageId);

        return ResponseEntity.ok("Added to wishlist");
    }

    @DeleteMapping("/{packageId}")
    public ResponseEntity<?> remove(@PathVariable UUID packageId,
            Authentication authentication) {

        String email = authentication.getName();

        wishlistService.removeFromWishlistByEmail(email, packageId);

        return ResponseEntity.ok("Removed");
    }

}