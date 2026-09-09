package com.aitquiz.backend.auth.dto;

import com.aitquiz.backend.user.entity.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request body for POST /api/v1/auth/register
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RegisterRequest {

    @NotBlank(message = "First name is required")
    @Size(max = User.NAME_MAX_LENGTH, message = "First name must be at most 50 characters")
    private String firstName;

    @NotBlank(message = "Last name is required")
    @Size(max = User.NAME_MAX_LENGTH, message = "Last name must be at most 50 characters")
    private String lastName;

    @NotBlank(message = "Nickname is required")
    @Size(min = 3, max = User.NICKNAME_MAX_LENGTH, message = "Nickname must be between 3 and 10 characters")
    private String nickname;

    @NotBlank(message = "Email is required")
    @Email(message = "Email must be valid")
    @Size(max = 255)
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 128, message = "Password must be between 8 and 128 characters")
    private String password;
}
