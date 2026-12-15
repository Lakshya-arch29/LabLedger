package com.labledger.entity;


import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

public class  CustomUserDetail implements UserDetails {
   private users user;
    public CustomUserDetail(users user) {
        this.user = user;
    }

    public users getUser() {
        return user;
    }

    public Long getUserId() {
        return user.getId();
    }

    public RoleEnum getRole() {
        return user.getRole();
    }
    @Override

    public Collection<? extends GrantedAuthority> getAuthorities() {
        if (user.getRole()== null) {
            return List.of();
        }
        // Use this.role.name() if role is an Enum
        return List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole()));
    }

    @Override
    public String getPassword() {
        return user.getPasswordHash();
    }

    @Override
    public String getUsername() {
        return user.getUsername();
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return user.isActive();
    }
}
