package com.quizgame.backend.leaderboard.entity;

import com.quizgame.backend.category.entity.Category;
import com.quizgame.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "player_category_stats")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PlayerCategoryStats {

    @EmbeddedId
    private PlayerCategoryStatsId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("userId")
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("categoryId")
    @JoinColumn(name = "category_id")
    private Category category;

    @Column(name = "total_score", nullable = false)
    @Builder.Default
    private Long totalScore = 0L;

    @Column(name = "total_games", nullable = false)
    @Builder.Default
    private Integer totalGames = 0;
}
