package com.labledger.config;

import com.labledger.entity.RoleEnum;
import com.labledger.entity.users;
import com.labledger.repository.UserRespository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HodBootstrapRunnerTest {

    @Mock
    private UserRespository userRespository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Test
    void doesNothingWhenHodAlreadyExists() {
        when(userRespository.existsByRole(RoleEnum.HOD)).thenReturn(true);

        HodBootstrapRunner runner = new HodBootstrapRunner(
                userRespository, passwordEncoder, "", "", "", ""
        );
        runner.run(new DefaultApplicationArguments());

        verify(userRespository, never()).save(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void createsHodFromEnvWhenNoneExists() {
        when(userRespository.existsByRole(RoleEnum.HOD)).thenReturn(false);
        when(userRespository.existsByUsername("admin-hod")).thenReturn(false);
        when(userRespository.existsByEmail("hod@college.edu")).thenReturn(false);
        when(passwordEncoder.encode("StrongPass#2026")).thenReturn("hashed-pw");

        HodBootstrapRunner runner = new HodBootstrapRunner(
                userRespository, passwordEncoder,
                " admin-hod ", " hod@college.edu ", "StrongPass#2026", "1982-05-14"
        );
        runner.run(new DefaultApplicationArguments());

        ArgumentCaptor<users> captor = ArgumentCaptor.forClass(users.class);
        verify(userRespository).save(captor.capture());
        users saved = captor.getValue();
        assertEquals("admin-hod", saved.getUsername());
        assertEquals("hod@college.edu", saved.getEmail());
        assertEquals(LocalDate.of(1982, 5, 14), saved.getDob());
        assertEquals("hashed-pw", saved.getPasswordHash());
        assertEquals(RoleEnum.HOD, saved.getRole());
        assertTrue(saved.isActive());
    }

    @Test
    void failsFastWhenEnvVarsMissingAndNoHodExists() {
        when(userRespository.existsByRole(RoleEnum.HOD)).thenReturn(false);

        HodBootstrapRunner runner = new HodBootstrapRunner(
                userRespository, passwordEncoder, "", "", "", ""
        );
        assertThrows(IllegalStateException.class, () -> runner.run(new DefaultApplicationArguments()));
    }

    @Test
    void failsFastWhenPasswordTooShortOrMatchesUsername() {
        when(userRespository.existsByRole(RoleEnum.HOD)).thenReturn(false);

        HodBootstrapRunner shortPw = new HodBootstrapRunner(
                userRespository, passwordEncoder, "hod", "hod@college.edu", "short", ""
        );
        assertThrows(IllegalStateException.class, () -> shortPw.run(new DefaultApplicationArguments()));

        HodBootstrapRunner sameAsUser = new HodBootstrapRunner(
                userRespository, passwordEncoder, "adminhod1", "hod@college.edu", "adminhod1", ""
        );
        assertThrows(IllegalStateException.class, () -> sameAsUser.run(new DefaultApplicationArguments()));
    }

    @Test
    void failsFastWhenDobFormatInvalid() {
        when(userRespository.existsByRole(RoleEnum.HOD)).thenReturn(false);
        when(userRespository.existsByUsername("admin-hod")).thenReturn(false);
        when(userRespository.existsByEmail("hod@college.edu")).thenReturn(false);

        HodBootstrapRunner runner = new HodBootstrapRunner(
                userRespository, passwordEncoder,
                "admin-hod", "hod@college.edu", "StrongPass#2026", "14-05-1982"
        );
        assertThrows(IllegalStateException.class, () -> runner.run(new DefaultApplicationArguments()));
    }
}
