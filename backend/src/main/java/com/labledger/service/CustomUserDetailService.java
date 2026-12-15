package com.labledger.service;

import com.labledger.entity.CustomUserDetail;
import com.labledger.entity.users;
import com.labledger.repository.UserRespository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailService implements UserDetailsService {
    private UserRespository userRespository;
      CustomUserDetailService(UserRespository userRespository) {
          this.userRespository = userRespository;
      }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        users user = userRespository.findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));
        return new CustomUserDetail(user);
    }
}
