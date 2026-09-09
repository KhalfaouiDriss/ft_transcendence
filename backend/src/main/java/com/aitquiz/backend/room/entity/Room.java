package com.aitquiz.backend.room.entity;

import com.aitquiz.backend.category.entity.Category;
import com.aitquiz.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "rooms")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Room {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Column(updatable = false, nullable = false)
	private UUID id;

	@Column(length = 100)
	private String name;

	@Column(nullable = false, unique = true, length = 10)
	private String code;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "host_id", nullable = false)
	@OnDelete(action = OnDeleteAction.CASCADE)
	private User host;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private RoomStatus status;

	@Column(name = "is_public", nullable = false)
	@Builder.Default
	private Boolean isPublic = true;

	@Column(name = "is_private", nullable = false)
	@Builder.Default
	private Boolean isPrivate = false;

	@Column(name = "min_players", nullable = false)
	@Builder.Default
	private Integer minPlayers = 2;

	@Column(name = "max_players")
	@Builder.Default
	private Integer maxPlayers = 10;

	@Column(name = "question_count")
	@Builder.Default
	private Integer questionCount = 5;

	@Column(name = "category")
	private String category;

	@ElementCollection(fetch = FetchType.EAGER)
	@CollectionTable(name = "room_subcategories", joinColumns = @JoinColumn(name = "room_id"))
	@Column(name = "subcategory")
	@Builder.Default
	private List<String> subcategories = new ArrayList<>();

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "category_id")
	private Category categoryEntity;

	@CreationTimestamp
	@Column(name = "created_at", nullable = false, updatable = false)
	private LocalDateTime createdAt;

	@OneToMany(mappedBy = "room", cascade = CascadeType.ALL, orphanRemoval = true)
	@Builder.Default
	private List<RoomParticipant> participants = new ArrayList<>();
}
