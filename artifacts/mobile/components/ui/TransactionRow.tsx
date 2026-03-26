import React from "react";
import { View, Text, StyleSheet, Pressable, Alert, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { Transaction } from "@/context/FinanceContext";
import { formatCurrencyFull } from "./FormatCurrency";
import * as Haptics from "expo-haptics";

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  Rent: "home",
  Electricity: "flash",
  Groceries: "basket",
  "Fruit/Diet": "nutrition",
  Household: "build",
  Petrol: "car",
  EMI: "card",
  Travel: "airplane",
  Café: "cafe",
  Fun: "happy",
  Shopping: "bag",
  SIP: "trending-up",
  Gold: "star",
  "Emergency Fund": "shield",
  Salary: "briefcase",
  "Studio Income": "musical-note",
  "Passive Income": "cash",
  Other: "ellipse",
};

const TYPE_COLORS: Record<string, string> = {
  income: Colors.success,
  expense: Colors.danger,
  saving: Colors.accent,
};

// Generates a stable color for user names not in the default set
function getUserColor(userName: string): string {
  const palette = [Colors.khushi, Colors.mukund, "#FF6B35", "#9B59B6", "#1ABC9C", "#E67E22"];
  let hash = 0;
  for (let i = 0; i < userName.length; i++) hash = userName.charCodeAt(i) + ((hash << 5) - hash);
  return palette[Math.abs(hash) % palette.length];
}

interface TransactionRowProps {
  transaction: Transaction;
  onDelete?: (id: number) => void;
  onEdit?: (transaction: Transaction) => void;
}

export function TransactionRow({ transaction, onDelete, onEdit }: TransactionRowProps) {
  const icon = CATEGORY_ICONS[transaction.category] || "ellipse";
  const typeColor = TYPE_COLORS[transaction.type] || Colors.textSecondary;
  const isIncome = transaction.type === "income";
  const isSaving = transaction.type === "saving";
  const userColor = transaction.user === "Khushi" ? Colors.khushi
    : transaction.user === "Mukund" ? Colors.mukund
    : getUserColor(transaction.user);

  const date = new Date(transaction.date);
  const dateStr = date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  const handlePress = () => {
    Haptics.selectionAsync();
    onEdit?.(transaction);
  };

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      transaction.category,
      `₹${transaction.amount} · ${transaction.user} · ${dateStr}`,
      [
        { text: "Edit", onPress: () => onEdit?.(transaction) },
        { text: "Delete", style: "destructive", onPress: () => onDelete?.(transaction.id) },
        { text: "Cancel", style: "cancel" },
      ]
    );
  };

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={handlePress}
      onLongPress={handleLongPress}
    >
      <View style={[styles.iconWrap, { backgroundColor: typeColor + "15" }]}>
        <Ionicons name={icon} size={18} color={typeColor} />
      </View>
      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={styles.category}>{transaction.category}</Text>
          <View style={styles.rightSide}>
            {transaction.receiptUrl ? (
              <Ionicons name="receipt-outline" size={13} color={Colors.textLight} />
            ) : null}
            <Text style={[styles.amount, { color: isIncome || isSaving ? Colors.success : Colors.danger }]}>
              {isIncome || isSaving ? "+" : "-"}{formatCurrencyFull(transaction.amount)}
            </Text>
          </View>
        </View>
        <View style={styles.bottomRow}>
          <View style={[styles.userDot, { backgroundColor: userColor }]} />
          <Text style={styles.user}>{transaction.user}</Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.date}>{dateStr}</Text>
          {transaction.note ? (
            <>
              <Text style={styles.dot}>·</Text>
              <Text style={styles.note} numberOfLines={1}>{transaction.note}</Text>
            </>
          ) : null}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={14} color={Colors.textLight} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: Colors.surface,
  },
  pressed: { opacity: 0.7 },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  info: { flex: 1, gap: 4 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rightSide: { flexDirection: "row", alignItems: "center", gap: 4 },
  category: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.text },
  amount: { fontFamily: "Inter_700Bold", fontSize: 14 },
  bottomRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  userDot: { width: 6, height: 6, borderRadius: 3 },
  user: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary },
  dot: { color: Colors.textLight, fontSize: 12 },
  date: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary },
  note: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textLight, flex: 1 },
});
