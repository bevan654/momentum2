import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/useAuthStore';
import { useNutrientGoalStore } from '../stores/useNutrientGoalStore';
import { getWeekBounds } from '../utils/weekBounds';
import { parseLocalDate, toLocalDateString } from '../utils/localDate';
import { useToday } from './useToday';

export interface WeeklyCalories {
  /** True until this week's other days have loaded; the meter then shows a placeholder of the same size. */
  loading: boolean;
  eaten: number;
  budget: number;
  /** Negative once the week is over budget. */
  remaining: number;
  /** Days of the week still to eat in, today included (0 for a past week, 7 for a future one). */
  daysLeft: number;
}

/**
 * Calories for the Monday-to-Sunday week containing `date`, against the daily goal × 7.
 * `liveCalories` is that day's total as the screen already has it, so edits show at once. The other
 * days come from one small query (grouped per day). It reruns when the viewed day changes (food
 * added or deleted on the day just left is only in the live total, so the old result would be
 * stale), the screen is focused or the app returns to the foreground; the previous result stays on
 * screen meanwhile. Null while the setting is off.
 */
export function useWeeklyCalories(date: string, liveCalories: number, calorieGoal: number): WeeklyCalories | null {
  const userId = useAuthStore((s) => s.user?.id);
  const enabled = useNutrientGoalStore((s) => s.weeklyBudgetEnabled);
  const loaded = useNutrientGoalStore((s) => s.loaded);
  const focused = useIsFocused();
  const today = useToday();
  const [tick, setTick] = useState(0);
  const [loadedWeek, setLoadedWeek] = useState<{ key: string; byDay: Record<string, number> } | null>(null);

  useEffect(() => {
    if (!loaded) useNutrientGoalStore.getState().loadConfigs();
  }, [loaded]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setTick((t) => t + 1);
    });
    return () => sub.remove();
  }, []);

  const week = getWeekBounds(date);
  const key = userId ? `${userId}:${week.start}` : '';

  useEffect(() => {
    if (!enabled || !focused || !userId) return;
    let cancelled = false;
    supabase
      .from('food_entries')
      .select('calories, is_planned, created_at')
      .eq('user_id', userId)
      .gte('created_at', parseLocalDate(week.start).toISOString())
      .lt('created_at', parseLocalDate(week.nextStart).toISOString())
      .order('created_at')
      .limit(2000)
      .then(({ data, error }) => {
        if (cancelled || error || !data) return;
        const byDay: Record<string, number> = {};
        for (const row of data) {
          if (row.is_planned) continue;
          const day = toLocalDateString(new Date(row.created_at));
          byDay[day] = (byDay[day] ?? 0) + (Number(row.calories) || 0);
        }
        setLoadedWeek({ key, byDay });
      });
    return () => { cancelled = true; };
  }, [enabled, focused, userId, date, week.start, week.nextStart, key, tick]);

  if (!enabled || !userId || calorieGoal <= 0) return null;

  const budget = Math.round(calorieGoal * 7);
  const todayIndex = week.days.indexOf(today);
  const daysLeft = todayIndex >= 0 ? 7 - todayIndex : today < week.start ? 7 : 0;
  if (!loadedWeek || loadedWeek.key !== key) {
    return { loading: true, eaten: 0, budget, remaining: budget, daysLeft };
  }

  // Every day but the viewed one from the query; the viewed one is the screen's live total.
  let others = 0;
  for (const [day, kcal] of Object.entries(loadedWeek.byDay)) if (day !== date) others += kcal;
  const eaten = Math.round(others + liveCalories);
  return { loading: false, eaten, budget, remaining: budget - eaten, daysLeft };
}
