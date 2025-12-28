package com.blureport.service;

import com.blureport.dto.*;
import com.blureport.model.Organization;
import com.blureport.model.User;
import com.blureport.repository.OrganizationRepository;
import com.blureport.repository.UserRepository;
import com.blureport.security.JwtTokenProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class AuthService {
    
    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private OrganizationRepository organizationRepository;
    
    @Autowired
    private PasswordEncoder passwordEncoder;
    
    @Autowired
    private JwtTokenProvider tokenProvider;
    
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        // Check if user exists
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already registered");
        }
        
        // Create or get organization
        String orgId;
        if ("worker".equals(request.getRole()) && request.getOrgName() != null) {
            Optional<Organization> existingOrg = organizationRepository.findByName(request.getOrgName());
            if (existingOrg.isPresent()) {
                orgId = existingOrg.get().getId();
            } else {
                Organization org = new Organization();
                org.setName(request.getOrgName());
                org = organizationRepository.save(org);
                orgId = org.getId();
            }
        } else if ("contractor".equals(request.getRole())) {
            Organization org = new Organization();
            org.setName(request.getOrgName() != null ? request.getOrgName() : request.getName() + "'s Organization");
            org = organizationRepository.save(org);
            orgId = org.getId();
        } else {
            throw new RuntimeException("Invalid role");
        }
        
        // Create user
        User user = new User();
        user.setEmail(request.getEmail());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setName(request.getName());
        user.setRole(request.getRole());
        user.setOrgId(orgId);
        user.setPrimaryLanguage(request.getPrimaryLanguage());
        
        user = userRepository.save(user);
        
        // Generate token
        String token = tokenProvider.generateToken(user.getId());
        
        // Create response
        UserDto userDto = new UserDto(
            user.getId(),
            user.getEmail(),
            user.getName(),
            user.getRole(),
            user.getOrgId(),
            user.getPrimaryLanguage()
        );
        
        return new AuthResponse(token, userDto);
    }
    
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Invalid email or password"));
        
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new RuntimeException("Invalid email or password");
        }
        
        String token = tokenProvider.generateToken(user.getId());
        
        UserDto userDto = new UserDto(
            user.getId(),
            user.getEmail(),
            user.getName(),
            user.getRole(),
            user.getOrgId(),
            user.getPrimaryLanguage()
        );
        
        return new AuthResponse(token, userDto);
    }
    
    public UserDto getCurrentUser(User user) {
        return new UserDto(
            user.getId(),
            user.getEmail(),
            user.getName(),
            user.getRole(),
            user.getOrgId(),
            user.getPrimaryLanguage()
        );
    }
}