package com.aitquiz.backend.user.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.SQLRestriction;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "users")
@SQLRestriction("is_deleted = false")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class User {

	public static final int NAME_MAX_LENGTH = 50;
	public static final int NICKNAME_MAX_LENGTH = 10;

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Column(updatable = false, nullable = false)
	@EqualsAndHashCode.Include
	private UUID id;

	@Column(name = "first_name", nullable = false, length = NAME_MAX_LENGTH)
	private String firstName;

	@Column(name = "last_name", nullable = false, length = NAME_MAX_LENGTH)
	private String lastName;

	@Column(nullable = false, unique = true, length = NICKNAME_MAX_LENGTH)
	private String nickname;

	@Column(nullable = false, unique = true, length = 255)
	private String email;

	@Column(name = "password_hash", length = 255)
	private String passwordHash;

	@Column(name = "avatar_url", length = 500)
	private String avatarUrl;

	@Column(name = "oauth_provider", length = 20)
	private String oauthProvider;

	@Column(name = "oauth_id", length = 255)
	private String oauthId;

	@Column(name = "is_2fa_enabled", nullable = false)
	@Builder.Default
	private Boolean is2faEnabled = false;

	@Column(name = "two_factor_secret", length = 255)
	private String twoFactorSecret;

	@Column(name = "is_deleted", nullable = false)
	@Builder.Default
	private Boolean isDeleted = false;

	@Column(name = "email_verified", nullable = false)
	@Builder.Default
	private Boolean emailVerified = false;


	@CreationTimestamp
	@Column(name = "created_at", nullable = false, updatable = false)
	private LocalDateTime createdAt;

	@UpdateTimestamp
	@Column(name = "updated_at", nullable = false)
	private LocalDateTime updatedAt;

	@OneToOne(mappedBy = "user", fetch = FetchType.LAZY)
	private com.aitquiz.backend.leaderboard.entity.PlayerStats playerStats;
}
