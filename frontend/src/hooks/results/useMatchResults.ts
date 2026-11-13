import { useCallback, useEffect, useState } from 'react';
import { UserService } from '@/services/user.service';
import { getApiErrorMessage } from '@/services/api';
import type { MatchResults, PersonalStats } from '@/types';

interface Resource<T> {
  key: string;
  data: T | null;
  loading: boolean;
  error: string | null;
}

const loading = <T,>(key: string): Resource<T> => ({ key, data: null, loading: true, error: null });

function normalizeStats(stats: PersonalStats): PersonalStats {
  const fields = ['score', 'pointsGained', 'correctAnswers', 'incorrectAnswers', 'accuracy', 'avgSpeedSeconds', 'bestStreak'] as const;
  if (!stats || fields.some((field) => !Number.isFinite(stats[field]) || stats[field] < 0) || stats.accuracy > 100) {
    throw new Error('Detailed match statistics are unavailable.');
  }
  const newRank = Number.isInteger(stats.newRank) && stats.newRank > 0 ? stats.newRank : 0;
  const previousRank = stats.previousRank != null && Number.isInteger(stats.previousRank) && stats.previousRank > 0 ? stats.previousRank : null;
  return {
    ...stats, categoryPerformance: stats.categoryPerformance ?? {}, newRank, previousRank,
    rankGained: previousRank != null && newRank > 0 ? previousRank - newRank : null,
  };
}

export function useMatchResults(gameId: string | undefined, userId: string | undefined) {
  const identifier = gameId?.trim().toUpperCase() ?? '';
  const key = JSON.stringify([identifier, userId]);
  const [results, setResults] = useState<Resource<MatchResults>>(() => loading(key));
  const [stats, setStats] = useState<Resource<PersonalStats>>(() => loading(key));
  const [resultsAttempt, setResultsAttempt] = useState(0);
  const [statsAttempt, setStatsAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    setResults(loading(key));
    if (!identifier || !userId) {
      setResults({ key, data: null, loading: false, error: !identifier ? 'The match identifier is missing.' : 'Sign in to view match results.' });
      return;
    }
    UserService.getMatchResults(identifier, userId, controller.signal)
      .then((data) => { if (!cancelled) setResults({ key, data, loading: false, error: null }); })
      .catch((error: unknown) => {
        if (!cancelled) setResults({ key, data: null, loading: false, error: getApiErrorMessage(error, 'Unable to load match results. Please retry.') });
      });
    return () => { cancelled = true; controller.abort(); };
  }, [identifier, userId, key, resultsAttempt]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    setStats(loading(key));
    if (!identifier || !userId) {
      setStats({ key, data: null, loading: false, error: 'Detailed match statistics are unavailable.' });
      return;
    }
    UserService.getMatchPersonalStats(identifier, controller.signal)
      .then((data) => {
        if (!cancelled) setStats({ key, data: normalizeStats(data), loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (!cancelled) setStats({ key, data: null, loading: false, error: getApiErrorMessage(error, 'Detailed match statistics are unavailable.') });
      });
    return () => { cancelled = true; controller.abort(); };
  }, [identifier, userId, key, statsAttempt]);

  // Hide the previous match/user immediately, before the replacement effects run.
  const currentResults = results.key === key ? results : loading<MatchResults>(key);
  const currentStats = stats.key === key ? stats : loading<PersonalStats>(key);
  const currentPlayer = currentResults.data?.players.find((player) => player.id.toLowerCase() === userId?.toLowerCase()) ?? null;
  const retryResults = useCallback(() => setResultsAttempt((attempt) => attempt + 1), []);
  const retryStats = useCallback(() => setStatsAttempt((attempt) => attempt + 1), []);
  return { results: currentResults, stats: currentStats, currentPlayer, retryResults, retryStats };
}
