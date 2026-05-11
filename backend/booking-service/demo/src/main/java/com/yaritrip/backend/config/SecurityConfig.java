package com.yaritrip.backend.config;

import com.yaritrip.backend.repository.UserRepository;
import com.yaritrip.backend.repository.BlacklistedTokenRepository;
import com.yaritrip.backend.security.CustomOAuth2UserService;
import com.yaritrip.backend.security.JwtAuthenticationFilter;
import com.yaritrip.backend.security.JwtService;
import com.yaritrip.backend.security.OAuth2SuccessHandler;

import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@RequiredArgsConstructor
public class SecurityConfig {

    private final CustomOAuth2UserService customOAuth2UserService;
    private final OAuth2SuccessHandler oAuth2SuccessHandler;
    private final BlacklistedTokenRepository blacklistedTokenRepository;

    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter(
            JwtService jwtService,
            UserRepository userRepository) {
        return new JwtAuthenticationFilter(jwtService, userRepository, blacklistedTokenRepository);
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http,
                                           JwtAuthenticationFilter jwtAuthenticationFilter) throws Exception {

        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(AbstractHttpConfigurer::disable)

            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )

            .authorizeHttpRequests(auth -> auth
                // Preflight
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/favicon.ico").permitAll()

                // Static Resources
                .requestMatchers("/css/**", "/js/**", "/images/**", "/uploads/**").permitAll()

                // Auth (public)
                .requestMatchers("/api/auth/register", "/api/auth/register-employee", "/api/auth/login", "/api/auth/logout").permitAll()
                .requestMatchers("/api/auth/validate").authenticated()

                // OAuth2
                .requestMatchers("/oauth2/**", "/login/oauth2/**").permitAll()

                // Public APIs
                .requestMatchers("/api/attractions/popular").permitAll()
                .requestMatchers("/api/attraction-packages/*").permitAll()
                .requestMatchers("/api/cities", "/api/destinations").permitAll()
                .requestMatchers("/api/stays").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/packages/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/packages").permitAll()

                // Admin (ADMIN role required) — must come BEFORE generic authenticated
                .requestMatchers("/api/admin/**").hasRole("ADMIN")

                // Payment APIs (authenticated)
                .requestMatchers("/api/payments/config").permitAll()
                .requestMatchers("/api/payments/**").authenticated()

                // Authenticated APIs
                .requestMatchers("/api/bookings/**").authenticated()
                .requestMatchers("/api/users/**").authenticated()
                .requestMatchers("/api/wallet/**").authenticated()
                .requestMatchers("/api/wishlist/**").authenticated()

                // Actuator health
                .requestMatchers("/actuator/health/**").permitAll()
                .requestMatchers("/actuator/**").hasRole("ADMIN")

                // Default: require authentication
                .anyRequest().authenticated()
            )

            .exceptionHandling(exception ->
                exception.authenticationEntryPoint((request, response, ex) -> {
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"error\": \"Unauthorized\", \"message\": \"" + ex.getMessage() + "\"}");
                })
            )

            .addFilterBefore(jwtAuthenticationFilter,
                    UsernamePasswordAuthenticationFilter.class)

            .oauth2Login(oauth -> oauth
                .userInfoEndpoint(userInfo ->
                    userInfo.userService(customOAuth2UserService)
                )
                .successHandler(oAuth2SuccessHandler)
            )

            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(List.of(
                "http://localhost:5174",
                "http://localhost:5173",
                "http://192.168.1.20:5173",
                "http://10.0.2.2:8081"
        ));

        configuration.setAllowedMethods(List.of(
                "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"
        ));

        configuration.setAllowedHeaders(List.of("*"));
        configuration.setExposedHeaders(List.of("Authorization"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }
}
