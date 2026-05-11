package com.yaritrip.backend.config;

import com.yaritrip.backend.model.User;
import com.yaritrip.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class AdminSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        String adminEmail = "admin@yaritrip.com";

        if (userRepository.findByEmail(adminEmail).isEmpty()) {
            User admin = User.builder()
                    .name("Admin")
                    .email(adminEmail)
                    .password(passwordEncoder.encode("admin123"))
                    .role("ADMIN")
                    .build();

            userRepository.save(admin);
            log.info("Admin account created: {}", adminEmail);
        } else {
            // Ensure existing admin has correct role and password
            userRepository.findByEmail(adminEmail).ifPresent(user -> {
                boolean changed = false;

                if (!"ADMIN".equals(user.getRole())) {
                    user.setRole("ADMIN");
                    changed = true;
                }

                // Re-encode password to ensure it matches "admin123"
                if (!passwordEncoder.matches("admin123", user.getPassword())) {
                    user.setPassword(passwordEncoder.encode("admin123"));
                    changed = true;
                }

                if (changed) {
                    userRepository.save(user);
                    log.info("Admin account updated: {}", adminEmail);
                } else {
                    log.info("Admin account already exists: {}", adminEmail);
                }
            });
        }
    }
}
