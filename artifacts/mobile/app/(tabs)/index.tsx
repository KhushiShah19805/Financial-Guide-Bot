import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { useFinance, Transaction } from "@/context/FinanceContext";
import { useSettings } from "@/context/SettingsContext";
import { StatCard } from "@/components/ui/StatCard";
import { WealthLevelBadge } from "@/components/ui/WealthLevelBadge";
import { TransactionRow } from "@/components/ui/TransactionRow";
import { EditTransactionModal } from "@/components/EditTransactionModal";
import { formatCurrency, formatCurrencyFull } from "@/components/ui/FormatCurrency";

function DailySafeSpend({
  monthlyExpenses,
  monthlyIncome,
  essentialsPct,
  lifestylePct,
}: {
  monthlyExpenses: number;
  monthlyIncome: number;
  essentialsPct: number;
  lifestylePct: number;
}) {
  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const daysPassed = today.getDate();
  const daysRemaining = daysInMonth - daysPassed;

  const totalAllowed = monthlyIncome * ((essentialsPct + lifestylePct) / 100);
  const remaining = Math.max(0, totalAllowed - monthlyExpenses);
  const dailySafe = daysRemaining > 0 ? remaining / daysRemaining : 0;

  return (
    <View style={dashStyles.dailyCard}>
      <Text style={dashStyles.dailyLabel}>Daily Safe Spend</Text>
      <Text style={dashStyles.dailyAmount}>{formatCurrency(dailySafe)}</Text>
      <Text style={dashStyles.dailySub}>
        {formatCurrency(remaining)} left · {daysRemaining}d remaining
      </Text>
    </View>
  );
}

const dashStyles = StyleSheet.create({
  dailyCard: {
    flex: 1,
    backgroundColor: Colors.primary,
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
  },
  dailyLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: "rgba(255,255,255,0.7)",
    marginBottom: 8,
  },
  dailyAmount: {
    fontFamily: "Inter_700Bold",
    fontSize: 32,
    color: "#FFFFFF",
  },
  dailySub: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: "rgba(255,255,255,0.6)",
    marginTop: 6,
  },
});

export default function Dashboard() {
  const insets = useSafeAreaInsets();
  const { summary, transactions, isLoading, deleteTransaction, refetchAll } = useFinance();
  const { settings } = useSettings();

  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const recentTransactions = transactions.slice(0, 5);

  const onRefresh = useCallback(() => {
    refetchAll();
  }, [refetchAll]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  const bufferPct = 100 - settings.essentialsPct - settings.lifestylePct - settings.investmentPct;
  const goalPct = ((summary?.netWorth || 0) / settings.goalAmount) * 100;

  const personNames = settings.persons.map((p) => p.name).join(" & ");
  const subtitle = `${settings.location} · Wealth Builders`;

  const budgetRows = [
    { label: `Essentials (${settings.essentialsPct}%)`, pct: settings.essentialsPct / 100, color: Colors.success },
    { label: `Lifestyle (${settings.lifestylePct}%)`, pct: settings.lifestylePct / 100, color: Colors.accent },
    { label: `Investment (${settings.investmentPct}%)`, pct: settings.investmentPct / 100, color: Colors.primaryLight },
    { label: `Buffer (${bufferPct}%)`, pct: bufferPct / 100, color: Colors.textLight },
  ];

  return (
    <>
      <ScrollView
        style={[styles.container]}
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 16, paddingBottom: bottomPad + 100 },
        ]}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={onRefresh} tintColor={Colors.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{personNames}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>
          <View style={styles.wealthChip}>
            <Text style={styles.wealthChipText}>
              {summary?.wealthLevelName || "Beginner"}
            </Text>
          </View>
        </View>

        {/* Net Worth Hero */}
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>Total Net Worth</Text>
          <Text style={styles.heroAmount}>
            {formatCurrencyFull(summary?.netWorth || 43000)}
          </Text>
          <WealthLevelBadge
            level={summary?.wealthLevel || 1}
            name={summary?.wealthLevelName || "Beginner"}
            netWorth={summary?.netWorth || 43000}
          />
        </View>

        {/* Daily Safe Spend + Monthly */}
        <View style={styles.row}>
          <DailySafeSpend
            monthlyExpenses={summary?.monthlyExpenses || 0}
            monthlyIncome={settings.monthlyIncome}
            essentialsPct={settings.essentialsPct}
            lifestylePct={settings.lifestylePct}
          />
          <View style={styles.monthlyRight}>
            <View style={[styles.miniCard, { flex: 1 }]}>
              <Text style={styles.miniLabel}>This Month In</Text>
              <Text style={[styles.miniAmount, { color: Colors.success }]}>
                {formatCurrency(summary?.monthlyIncome || 0)}
              </Text>
            </View>
            <View style={[styles.miniCard, { flex: 1 }]}>
              <Text style={styles.miniLabel}>This Month Out</Text>
              <Text style={[styles.miniAmount, { color: Colors.danger }]}>
                {formatCurrency(summary?.monthlyExpenses || 0)}
              </Text>
            </View>
          </View>
        </View>

        {/* Stats Row — Dynamic Persons */}
        <View style={styles.statsGrid}>
          {settings.persons.slice(0, 2).map((p) => (
            <StatCard
              key={p.id}
              label={`${p.name} Savings`}
              amount={
                p.name === "Khushi" ? (summary?.khushiSavings ?? p.initialSavings) :
                p.name === "Mukund" ? (summary?.mukundSavings ?? p.initialSavings) :
                p.initialSavings
              }
              icon={p.type === "business" ? "business" : "person"}
              color={p.color}
            />
          ))}
        </View>
        <View style={styles.statsGrid}>
          <StatCard
            label="Investments"
            amount={summary?.totalInvestments || 0}
            icon="trending-up"
            color={Colors.accent}
          />
          <StatCard
            label="Total Savings"
            amount={summary?.totalSavings || 0}
            icon="wallet"
            color={Colors.success}
          />
        </View>

        {/* Goal Progress */}
        <View style={styles.goalCard}>
          <View style={styles.goalRow}>
            <Text style={styles.goalLabel}>Goal: {formatCurrencyFull(settings.goalAmount)}</Text>
            <Text style={styles.goalPct}>{Math.min(goalPct, 100).toFixed(1)}%</Text>
          </View>
          <View style={styles.goalBar}>
            <View style={[styles.goalFill, { width: `${Math.min(goalPct, 100)}%` }]} />
          </View>
          <Text style={styles.goalSub}>
            {formatCurrencyFull(Math.max(0, settings.goalAmount - (summary?.netWorth || 0)))} more to reach your 3-year goal
          </Text>
        </View>

        {/* Budget Breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Budget Framework</Text>
          <View style={styles.budgetCard}>
            {budgetRows.map((item) => (
              <View key={item.label} style={styles.budgetRow}>
                <View style={[styles.budgetDot, { backgroundColor: item.color }]} />
                <Text style={styles.budgetLabel}>{item.label}</Text>
                <Text style={styles.budgetAmt}>
                  {formatCurrency(settings.monthlyIncome * item.pct)}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Recent Transactions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          {recentTransactions.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No transactions yet</Text>
              <Text style={styles.emptySubText}>Add your first transaction using the + tab</Text>
            </View>
          ) : (
            <View style={styles.txList}>
              {recentTransactions.map((tx, i) => (
                <View key={tx.id}>
                  <TransactionRow
                    transaction={tx}
                    onDelete={deleteTransaction}
                    onEdit={setEditingTx}
                  />
                  {i < recentTransactions.length - 1 && <View style={styles.divider} />}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <EditTransactionModal
        transaction={editingTx}
        visible={!!editingTx}
        onClose={() => setEditingTx(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, gap: 16 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  greeting: { fontFamily: "Inter_700Bold", fontSize: 22, color: Colors.text },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  wealthChip: { backgroundColor: Colors.primary, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  wealthChipText: { fontFamily: "Inter_600SemiBold", fontSize: 12, color: "#FFFFFF" },
  heroCard: {
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 24,
    gap: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  heroLabel: { fontFamily: "Inter_500Medium", fontSize: 14, color: Colors.textSecondary },
  heroAmount: { fontFamily: "Inter_700Bold", fontSize: 36, color: Colors.text },
  row: { flexDirection: "row", gap: 12 },
  monthlyRight: { flex: 1, gap: 10 },
  miniCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  miniLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: Colors.textSecondary, marginBottom: 4 },
  miniAmount: { fontFamily: "Inter_700Bold", fontSize: 18 },
  statsGrid: { flexDirection: "row", gap: 10 },
  goalCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  goalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  goalLabel: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.text },
  goalPct: { fontFamily: "Inter_700Bold", fontSize: 14, color: Colors.primary },
  goalBar: { height: 8, backgroundColor: Colors.border, borderRadius: 4, overflow: "hidden" },
  goalFill: { height: "100%", backgroundColor: Colors.primary, borderRadius: 4 },
  goalSub: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary },
  section: { gap: 10 },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 17, color: Colors.text },
  budgetCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  budgetRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  budgetDot: { width: 10, height: 10, borderRadius: 5 },
  budgetLabel: { fontFamily: "Inter_400Regular", fontSize: 14, color: Colors.text, flex: 1 },
  budgetAmt: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.text },
  txList: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  divider: { height: 1, backgroundColor: Colors.border, marginLeft: 68 },
  emptyState: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    gap: 8,
  },
  emptyText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.text },
  emptySubText: { fontFamily: "Inter_400Regular", fontSize: 14, color: Colors.textSecondary, textAlign: "center" },
});
