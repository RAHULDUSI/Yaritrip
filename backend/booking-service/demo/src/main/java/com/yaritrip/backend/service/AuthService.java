package com.yaritrip.backend.service;

import com.yaritrip.backend.dto.*;
import com.yaritrip.backend.exception.ConflictException;
import com.yaritrip.backend.exception.UnauthorizedException;
import com.yaritrip.backend.model.User;
import com.yaritrip.backend.repository.UserRepository;
import com.yaritrip.backend.security.JwtService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final WalletService walletService;
    private final NotificationService notificationService;

    @Transactional
    public String register(RegisterRequest request) {

        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException("Passwords do not match");
        }

        boolean emailExists = userRepository.existsByEmail(request.getEmail());
        boolean mobileExists = request.getMobile() != null
                && !request.getMobile().isBlank()
                && userRepository.existsByMobile(request.getMobile());

        if (emailExists) {
            throw new ConflictException("Email already registered");
        }
        if (mobileExists) {
            throw new ConflictException("Mobile number already registered");
        }

        User user = User.builder()
                .name(request.getName().trim())
                .email(request.getEmail().toLowerCase().trim())
                .mobile(request.getMobile() != null ? request.getMobile().trim() : null)
                .password(passwordEncoder.encode(request.getPassword()))
                .role("USER")
                .build();

        userRepository.save(user);

        try {
            walletService.getOrCreateWallet(user);
            notificationService.sendWelcome(user.getEmail(), user.getName());
        } catch (Exception e) {
            log.warn("Post-registration task failed for {}: {}", user.getEmail(), e.getMessage());
        }

        log.info("New user registered: {}", user.getEmail());

        return "User registered successfully";
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {

        String identifier = request.getEmail().trim();

        User user = userRepository
                .findByEmailOrMobile(identifier, identifier)
                .orElseThrow(() -> new UnauthorizedException("Invalid credentials"));

        // Skip password check for OAuth users (password is "OAUTH_USER")
        if (!"OAUTH_USER".equals(user.getPassword())) {
            if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
                throw new UnauthorizedException("Invalid credentials");
            }
        } else {
            throw new UnauthorizedException("Please use Google login for this account");
        }

        String token = jwtService.generateToken(user.getEmail());

        try {
            notificationService.sendLoginAlert(user.getEmail());
        } catch (Exception e) {
            log.warn("Login alert failed for {}: {}", user.getEmail(), e.getMessage());
        }

        log.info("User logged in: {}", user.getEmail());

        return LoginResponse.builder()
                .token(token)
                .id(user.getId().toString())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole())
                .profileImage(user.getProfileImage())
                .build();
    }
}
