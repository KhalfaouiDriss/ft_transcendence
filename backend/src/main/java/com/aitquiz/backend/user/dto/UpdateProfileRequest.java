package com.aitquiz.backend.user.dto;

import com.aitquiz.backend.user.entity.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UpdateProfileRequest {

    @Size(min = 3, max = User.NICKNAME_MAX_LENGTH, message = "Nickname must be between 3 and 10 characters")
    private String nickname;

    @Email(message = "Email must be valid")
    @Size(max = 255)
    private String email;

    @Size(max = 500, message = "Avatar URL must not exceed 500 characters")
    private String avatarUrl;

    public UpdateProfileRequest(String nickname, String email) {
        this.nickname = nickname;
        this.email = email;
    }
}
