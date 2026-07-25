package com.quizgame.backend.game.entity;

import com.quizgame.backend.question.entity.Question;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "game_questions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GameQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "game_id", nullable = false)
    private Game game;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @Column(name = "order_index", nullable = false)
    private Integer orderIndex;

    @Column(name = "time_limit_secs", nullable = false)
    @Builder.Default
    private Integer timeLimitSecs = 30;

    @OneToMany(mappedBy = "gameQuestion", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<GameAnswer> answers = new ArrayList<>();
}
