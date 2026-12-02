import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { View, Text, Switch, StyleSheet } from 'react-native';
import { useColors, type ThemeColors } from '../../../theme/useColors';
import { sw, ms } from '../../../theme/responsive';
import { Fonts } from '../../../theme/typography';
import { useAuthStore } from '../../../stores/useAuthStore';
import { useFoodLogStore } from '../../../stores/useFoodLogStore';
import { useNutrientGoalStore } from '../../../stores/useNutrientGoalStore';
import { useSupplementStore } from '../../../stores/useSupplementStore';
import { GoalRow } from './SettingsPrimitives';

/* ─── Nutrition Goals Editor ─────────────────────────────── */

export function NutritionGoalsEditor() {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const userId = useAuthStore((s) => s.user?.id);
  const weeklyEnabled = useNutrientGoalStore((s) => s.weeklyBudgetEnabled);
  const setWeeklyEnabled = useNutrientGoalStore((s) => s.setWeeklyBudgetEnabled);
  const configsLoaded = useNutrientGoalStore((s) => s.loaded);
  useEffect(() => {
    if (!configsLoaded) useNutrientGoalStore.getState().loadConfigs();
  }, [configsLoaded]);
  const goals = useFoodLogStore((s) => s.goals);
  const updateGoals = useFoodLogStore((s) => s.updateGoals);
  const waterGoal = useSupplementStore((s) => s.waterGoal);
  const updateSupplementGoals = useSupplementStore((s) => s.updateSupplementGoals);

  const goalsLoaded = useFoodLogStore((s) => s.goalsLoaded);
  const [cal, setCal] = useState(String(goals.calorie_goal));

  // Show the account's goal once it loads (the field starts on the 2000 kcal default).
  useEffect(() => {
    if (userId && !goalsLoaded) useFoodLogStore.getState().fetchGoals(userId);
  }, [userId, goalsLoaded]);
  useEffect(() => {
    setCal(String(goals.calorie_goal));
  }, [goals.calorie_goal]);
  const [waterText, setWaterText] = useState(String(waterGoal));
  useEffect(() => {
    setWaterText(String(waterGoal));
  }, [waterGoal]);

  const handleCalBlur = useCallback(() => {
    if (!userId) return;
    const num = parseInt(cal, 10);
    // Unchanged, or the real goal hasn't loaded: saving would overwrite it with the default.
    if (num === goals.calorie_goal || !goalsLoaded) {
      setCal(String(goals.calorie_goal));
    } else if (!isNaN(num) && num > 0) {
      updateGoals(userId, { calorie_goal: num });
    } else {
      setCal(String(goals.calorie_goal));
    }
  }, [userId, cal, goals.calorie_goal, goalsLoaded, updateGoals]);

  const handleWaterBlur = useCallback(() => {
    if (!userId) return;
    const val = parseInt(waterText, 10);
    // Unchanged (e.g. tapped through before the real goal loaded): saving would write the default.
    if (val === waterGoal) {
      setWaterText(String(waterGoal));
      return;
    }
    if (!isNaN(val) && val > 0) {
      updateSupplementGoals(userId, { water_goal: val });
    } else {
      setWaterText(String(waterGoal));
    }
  }, [userId, waterText, waterGoal, updateSupplementGoals]);

  return (
    <View>
      <GoalRow label="Calories" value={cal} onChange={setCal} onBlur={handleCalBlur} unit="kcal" />
      <View style={styles.weeklyRow}>
        <View style={styles.weeklyText}>
          <Text style={styles.weeklyLabel}>Weekly budget</Text>
          <Text style={styles.weeklyHint}>
            Track the week too ({((parseInt(cal, 10) || goals.calorie_goal) * 7).toLocaleString()} kcal, Mon–Sun). A big day is fine if the week stays on target.
          </Text>
        </View>
        <Switch
          value={weeklyEnabled}
          onValueChange={setWeeklyEnabled}
          trackColor={{ false: colors.accentRed + '60', true: colors.accentGreen + '60' }}
          thumbColor={weeklyEnabled ? colors.accentGreen : colors.accentRed}
        />
      </View>
      <GoalRow label="Water" value={waterText} onChange={setWaterText} onBlur={handleWaterBlur} unit="ml" />
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    weeklyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: sw(12), paddingVertical: sw(6) },
    weeklyText: { flex: 1, gap: sw(2) },
    weeklyLabel: { color: colors.textPrimary, fontSize: ms(14), lineHeight: ms(20), fontFamily: Fonts.medium },
    weeklyHint: { color: colors.textTertiary, fontSize: ms(11), lineHeight: ms(15), fontFamily: Fonts.medium },
  });
