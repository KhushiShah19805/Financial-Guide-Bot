import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Colors from "@/constants/colors";

interface WealthLevelBadgeProps {
  level: number;
  name: string;
  netWorth: number;
}

const GOAL = 3000000;

const LEVEL_COLORS = [
  Colors.textLight,
  "#CD7F32",
  "#C0C0C0",
  "#FFD700",
  Colors.primary,
  "#9B59B6",
];

export function WealthLevelBadge({ level, name, netWorth }: WealthLevelBadgeProps) {
  const progress = Math.min((netWorth / GOAL) * 100, 100);
  const color = LEVEL_COLORS[level] || Colors.primary;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={[styles.levelBadge, { backgroundColor: color + "20", borderColor: color }]}>
          <Text style={[styles.levelNum, { color }]}>L{level}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.levelName}>{name}</Text>
          <Text style={styles.goalText}>{progress.toFixed(1)}% to ₹30L goal</Text>
        </View>
      </View>
      <View style={styles.barBg}>
        <View style={[styles.barFill, { width: `${progress}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  levelBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  levelNum: {
    fontFamily: "Inter_700Bold",
    fontSize: 14,
  },
  info: {
    flex: 1,
  },
  levelName: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    color: Colors.text,
  },
  goalText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  barBg: {
    height: 8,
    backgroundColor: Colors.border,
    borderRadius: 4,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 4,
  },
});
