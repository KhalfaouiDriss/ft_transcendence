package com.aitquiz.backend.leaderboard.entity;

import com.aitquiz.backend.category.entity.Category;
import com.aitquiz.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;
import org.springframework.data.domain.Persistable;

@Entity
@Table(name = "player_category_stats")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PlayerCategoryStats implements Persistable<PlayerCategoryStatsId> {

    @EmbeddedId
    private PlayerCategoryStatsId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("userId")
    @JoinColumn(name = "user_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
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

    @Column(name = "total_wins", nullable = false)
    @Builder.Default
    private Integer totalWins = 0;

    @Column(name = "total_answers", nullable = false)
    @Builder.Default
    private Long totalAnswers = 0L;

    @Column(name = "correct_answers", nullable = false)
    @Builder.Default
    private Long correctAnswers = 0L;

    @Transient
    @Builder.Default
    private boolean isNewRecord = true;

    @Override
    public PlayerCategoryStatsId getId() {
        return id;
    }

    @Override
    public boolean isNew() {
        return isNewRecord;
    }

    @PrePersist
    @PostLoad
    void markNotNew() {
        this.isNewRecord = false;
    }
}
