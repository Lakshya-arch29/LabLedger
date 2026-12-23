package com.labledger.config;

import com.labledger.entity.RoleEnum;
import com.labledger.entity.users;
import com.labledger.repository.UserRespository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

@Component
public class HodBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(HodBootstrapRunner.class);

    private final UserRespository userRespository;
    private final PasswordEncoder passwordEncoder;
    private final String hodUsername;
    private final String hodEmail;
    private final String hodPassword;
    private final String hodDob;

    public HodBootstrapRunner(UserRespository userRespository,
                              PasswordEncoder passwordEncoder,
                              @Value("${HOD_USERNAME:}") String hodUsername,
                              @Value("${HOD_EMAIL:}") String hodEmail,
                              @Value("${HOD_PASSWORD:}") String hodPassword,
                              @Value("${HOD_DOB:}") String hodDob) {
        this.userRespository = userRespository;
        this.passwordEncoder = passwordEncoder;
        this.hodUsername = hodUsername;
        this.hodEmail = hodEmail;
        this.hodPassword = hodPassword;
        this.hodDob = hodDob;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRespository.existsByRole(RoleEnum.HOD)) {
            return;
        }

        String username = hodUsername == null ? "" : hodUsername.trim();
        String email = hodEmail == null ? "" : hodEmail.trim();
        String password = hodPassword == null ? "" : hodPassword;
        String dobText = hodDob == null ? "" : hodDob.trim();

        if (username.isEmpty() || email.isEmpty() || password.isEmpty()) {
            throw new IllegalStateException(
                    "No HOD account exists. Set HOD_USERNAME, HOD_EMAIL, and HOD_PASSWORD in your environment or .env file."
            );
        }
        if (password.length() < 8) {
            throw new IllegalStateException("HOD_PASSWORD must be at least 8 characters long.");
        }
        if (password.equals(username)) {
            throw new IllegalStateException("HOD_PASSWORD must not be the same as HOD_USERNAME.");
        }
        if (userRespository.existsByUsername(username)) {
            throw new IllegalStateException("Cannot bootstrap HOD: username '" + username + "' is already taken.");
        }
        if (userRespository.existsByEmail(email)) {
            throw new IllegalStateException("Cannot bootstrap HOD: email '" + email + "' is already taken.");
        }

        LocalDate dob = null;
        if (!dobText.isEmpty()) {
            try {
                dob = LocalDate.parse(dobText);
            } catch (DateTimeParseException ex) {
                throw new IllegalStateException("HOD_DOB must be in YYYY-MM-DD format.", ex);
            }
        }

        users hod = new users();
        hod.setUsername(username);
        hod.setEmail(email);
        hod.setDob(dob);
        hod.setPasswordHash(passwordEncoder.encode(password));
        hod.setRole(RoleEnum.HOD);
        hod.setActive(true);
        userRespository.save(hod);

        log.info("Bootstrapped initial HOD account '{}'.", username);
    }
}
