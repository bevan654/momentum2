import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import { useColors, type ThemeColors } from '../../theme/useColors';
import { sw, ms } from '../../theme/responsive';
import { Fonts } from '../../theme/typography';
import type { WeeklyCalories } from '../../hooks/useWeeklyCalories';

interface Props {
  week: WeeklyCalories;
}

/** Weekly calorie budget: a bar that drains as the week's calories are eaten, red once over. */
function WeeklyCalorieMeter({ week }: Props) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { loading, eaten, budget, remaining, daysLeft } = week;
  const left = loading ? 0 : budget > 0 ? Math.max(0, Math.min(remaining / budget, 1)) : 0;
  const over = remaining < 0;
  const color = over ? colors.accentRed : eaten / budget >= 0.9 ? colors.accentOrange : colors.accent;

  const fill = useSharedValue(left);
  useEffect(() => {
    fill.value = withTiming(left, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [left]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));

  const perDay = !loading && !over && daysLeft > 0 ? Math.round(remaining / daysLeft) : 0;

  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityLabel={over ? `${(-remaining).toLocaleString()} calories over the weekly budget` : `${remaining.toLocaleString()} of ${budget.toLocaleString()} weekly calories left`}
    >
      <View style={styles.header}>
        <Text style={styles.label}>This week</Text>
        <Text style={[styles.value, over && { color: colors.accentRed }]}>
          {loading ? '—' : over ? `over by ${(-remaining).toLocaleString()} kcal` : `${remaining.toLocaleString()} kcal left`}
        </Text>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { backgroundColor: color }, fillStyle]} />
      </View>
      <Text style={styles.caption}>
        {loading ? ' ' : `${eaten.toLocaleString()} of ${budget.toLocaleString()} eaten${perDay > 0 ? ` · ~${perDay.toLocaleString()}/day for ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}` : ''}`}
      </Text>
    </View>
  );
}

export default React.memo(WeeklyCalorieMeter);

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: { alignSelf: 'stretch', gap: sw(6) },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
    label: {
      color: colors.textSecondary,
      fontSize: ms(11),
      lineHeight: ms(15),
      fontFamily: Fonts.semiBold,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    value: { color: colors.textPrimary, fontSize: ms(13), lineHeight: ms(17), fontFamily: Fonts.bold },
    track: {
      height: sw(8),
      borderRadius: sw(4),
      backgroundColor: colors.ring.track,
      overflow: 'hidden',
    },
    fill: { height: '100%', borderRadius: sw(4) },
    caption: { color: colors.textTertiary, fontSize: ms(10), lineHeight: ms(14), fontFamily: Fonts.medium },
  });
