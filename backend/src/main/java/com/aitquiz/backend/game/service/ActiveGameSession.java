package com.aitquiz.backend.game.service;

import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ScheduledFuture;

final class ActiveGameSession {

	private final UUID gameId;
	private final int totalQuestions;
	private final Set<UUID> submittedUserIds = Collections.synchronizedSet(new HashSet<>());
	private int currentQuestionIndex;
	private boolean questionActive;
	private ScheduledFuture<?> scheduledTimer;
	private long questionStartedAtEpochMs;
	private int currentTimeLimitSecs = 30;

	ActiveGameSession(UUID gameId, int totalQuestions) {
		this.gameId = gameId;
		this.totalQuestions = totalQuestions;
	}

	UUID getGameId() {
		return gameId;
	}

	int getTotalQuestions() {
		return totalQuestions;
	}

	int getCurrentQuestionIndex() {
		return currentQuestionIndex;
	}

	void setCurrentQuestionIndex(int currentQuestionIndex) {
		this.currentQuestionIndex = currentQuestionIndex;
	}

	boolean isQuestionActive() {
		return questionActive;
	}

	void setQuestionActive(boolean questionActive) {
		this.questionActive = questionActive;
	}

	Set<UUID> getSubmittedUserIds() {
		return submittedUserIds;
	}

	long getQuestionStartedAtEpochMs() {
		return questionStartedAtEpochMs;
	}

	void setQuestionStartedAtEpochMs(long questionStartedAtEpochMs) {
		this.questionStartedAtEpochMs = questionStartedAtEpochMs;
	}

	int getCurrentTimeLimitSecs() {
		return currentTimeLimitSecs;
	}

	void setCurrentTimeLimitSecs(int currentTimeLimitSecs) {
		this.currentTimeLimitSecs = currentTimeLimitSecs;
	}

	void setScheduledTimer(ScheduledFuture<?> scheduledTimer) {
		cancelTimer();
		this.scheduledTimer = scheduledTimer;
	}

	void cancelTimer() {
		if (scheduledTimer != null && !scheduledTimer.isDone())
			scheduledTimer.cancel(false);
	}
}
