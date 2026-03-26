import React, { useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { useFinance } from "@/context/FinanceContext";
import { useSettings } from "@/context/SettingsContext";
import { formatCurrency, formatCurrencyFull } from "@/components/ui/FormatCurrency";

type ChartBar = { label: string; amount: number; color: string };

function SimpleBarChart({ data, maxVal }: { data: ChartBar[]; maxVal: number }) {
  if (data.length === 0) return null;
  return (
    <View style={chartStyles.container}>
      {data.map((item) => {
        const pct = maxVal > 0 ? (item.amount / maxVal) * 100 : 0;
        return (
          <View key={item.label} style={chartStyles.row}>
            <Text style={chartStyles.label} numberOfLines={1}>{item.label}</Text>
            <View style={chartStyles.barContainer}>
              <View style={[chartStyles.bar, { width: `${Math.max(pct, 2)}%`, backgroundColor: item.color }]} />
            </View>
            <Text style={chartStyles.value}>{formatCurrency(item.amount)}</Text>
          </View>
        );
      })}
    </View>
  );
}

const chartStyles = StyleSheet.create({
  container: { gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  label: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary, width: 72 },
  barContainer: { flex: 1, height: 12, backgroundColor: Colors.border, borderRadius: 6, overflow: "hidden" },
  bar: { height: "100%", borderRadius: 6 },
  value: { fontFamily: "Inter_600SemiBold", fontSize: 12, color: Colors.text, width: 52, textAlign: "right" },
});

const CATEGORY_COLORS: Record<string, string> = {
  Rent: "#E63946", Electricity: "#F77F00", Groceries: "#52B788",
  "Fruit/Diet": "#90BE6D", Household: "#577590", Petrol: "#F4A261",
  EMI: "#E63946", Travel: "#118AB2", Café: "#FFB703", Fun: "#8338EC",
  Shopping: "#FB5607", SIP: "#3A86FF", Gold: "#E9C46A",
  "Emergency Fund": "#52B788", Salary: "#52B788", "Studio Income": "#3A86FF",
  "Passive Income": "#06D6A0", Other: Colors.textLight,
};

function getCategoryColor(cat: string): string {
  if (CATEGORY_COLORS[cat]) return CATEGORY_COLORS[cat];
  let hash = 0;
  for (let i = 0; i < cat.length; i++) hash = cat.charCodeAt(i) + ((hash << 5) - hash);
  const colors = ["#E63946", "#3A86FF", "#52B788", "#FFB703", "#8338EC", "#F4A261", "#118AB2", "#06D6A0"];
  return colors[Math.abs(hash) % colors.length];
}

function AlertCard({ text, type }: { text: string; type: "warning" | "success" | "info" }) {
  const c = {
    warning: { bg: "#FFF3CD", border: Colors.warning, icon: "warning" as const, iconColor: Colors.warning },
    success: { bg: "#D4EDDA", border: Colors.success, icon: "checkmark-circle" as const, iconColor: Colors.success },
    info: { bg: "#D1ECF1", border: "#17A2B8", icon: "information-circle" as const, iconColor: "#17A2B8" },
  }[type];
  return (
    <View style={[alertStyles.card, { backgroundColor: c.bg, borderLeftColor: c.border }]}>
      <Ionicons name={c.icon} size={18} color={c.iconColor} />
      <Text style={alertStyles.text}>{text}</Text>
    </View>
  );
}

const alertStyles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, borderRadius: 12, borderLeftWidth: 3 },
  text: { fontFamily: "Inter_400Regular", fontSize: 13, color: Colors.text, flex: 1, lineHeight: 18 },
});

export default function Insights() {
  const insets = useSafeAreaInsets();
  const { transactions, summary } = useFinance();
  const { settings } = useSettings();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const monthlyTx = useMemo(
    () => transactions.filter((t) => {
      const d = new Date(t.date);
      return d.getMonth() + 1 === currentMonth && d.getFullYear() === currentYear;
    }),
    [transactions, currentMonth, currentYear]
  );

  const expenses = monthlyTx.filter((t) => t.type === "expense");
  const income = monthlyTx.filter((t) => t.type === "income");
  const savings = monthlyTx.filter((t) => t.type === "saving");

  // Dynamic person spending data
  const personSpending = useMemo(() => {
    return settings.persons.map((person) => {
      const personExpenses = expenses.filter((t) => t.user === person.name).reduce((s, t) => s + t.amount, 0);
      const personIncome = income.filter((t) => t.user === person.name).reduce((s, t) => s + t.amount, 0);
      const personSavings = savings.filter((t) => t.user === person.name).reduce((s, t) => s + t.amount, 0);
      return { person, expenses: personExpenses, income: personIncome, savings: personSavings };
    });
  }, [settings.persons, expenses, income, savings]);

  const totalExpenses = expenses.reduce((s, t) => s + t.amount, 0);

  const categoryData = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((t) => { map[t.category] = (map[t.category] || 0) + t.amount; });
    return Object.entries(map)
      .map(([label, amount]) => ({ label, amount, color: getCategoryColor(label) }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);
  }, [expenses]);

  const maxCategory = Math.max(...categoryData.map((d) => d.amount), 1);

  const essentialsBudget = settings.monthlyIncome * (settings.essentialsPct / 100);
  const lifestyleBudget = settings.monthlyIncome * (settings.lifestylePct / 100);

  const essentialCategories = ["Rent", "Electricity", "Groceries", "Fruit/Diet", "Household", "Petrol", "EMI"];
  const lifestyleCategories = ["Travel", "Café", "Fun", "Shopping"];
  const essentialSpent = expenses.filter((t) => essentialCategories.includes(t.category)).reduce((s, t) => s + t.amount, 0);
  const lifestyleSpent = expenses.filter((t) => lifestyleCategories.includes(t.category)).reduce((s, t) => s + t.amount, 0);

  const alerts = useMemo(() => {
    const list: { text: string; type: "warning" | "success" | "info" }[] = [];
    if (essentialSpent > essentialsBudget * 0.9) {
      list.push({ text: `Essentials at ${((essentialSpent / essentialsBudget) * 100).toFixed(0)}% of ₹${essentialsBudget.toFixed(0)} budget`, type: "warning" });
    }
    if (lifestyleSpent > lifestyleBudget * 0.8) {
      list.push({ text: `Lifestyle at ${((lifestyleSpent / lifestyleBudget) * 100).toFixed(0)}% of ₹${lifestyleBudget.toFixed(0)} budget`, type: "warning" });
    }
    const petrol = expenses.filter((t) => t.category === "Petrol").reduce((s, t) => s + t.amount, 0);
    if (petrol > 3000) {
      list.push({ text: `Petrol is ₹${petrol.toFixed(0)} this month — consider reviewing vehicle use`, type: "info" });
    }
    // Per-person insight
    personSpending.forEach(({ person, expenses: exp }) => {
      if (exp > settings.monthlyIncome * 0.4) {
        list.push({ text: `${person.name}'s spending (₹${exp.toFixed(0)}) is high this month`, type: "warning" });
      }
    });
    if (totalExpenses < settings.monthlyIncome * 0.6) {
      list.push({ text: "Great spending control this month! You're under budget.", type: "success" });
    }
    if (list.length === 0) {
      list.push({ text: "No alerts this month — keep tracking your spending!", type: "info" });
    }
    return list;
  }, [essentialSpent, lifestyleSpent, totalExpenses, personSpending, essentialsBudget, lifestyleBudget, expenses, settings.monthlyIncome]);

  const goalProgress = ((summary?.netWorth || 43000) / settings.goalAmount) * 100;
  const monthsToGoal = summary && summary.netWorth < settings.goalAmount
    ? Math.ceil((settings.goalAmount - summary.netWorth) / (settings.monthlyIncome * (settings.investmentPct / 100)))
    : 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: bottomPad + 100 }]}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageTitle}>Insights</Text>

      {/* Budget Intelligence */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Budget Intelligence</Text>
        <View style={styles.alertList}>
          {alerts.map((a, i) => <AlertCard key={i} text={a.text} type={a.type} />)}
        </View>
      </View>

      {/* Account Spending Breakdown — Dynamic */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account Breakdown</Text>
        <View style={styles.card}>
          {/* Split bar */}
          {personSpending.length >= 2 && totalExpenses > 0 ? (
            <>
              <View style={styles.compRow}>
                {personSpending.map(({ person, expenses: exp }) => (
                  <View key={person.id} style={styles.compUser}>
                    <View style={[styles.compDot, { backgroundColor: person.color }]} />
                    <Text style={styles.compName} numberOfLines={1}>{person.name}</Text>
                    <Text style={[styles.compAmt, { color: person.color }]}>{formatCurrency(exp)}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.splitBar}>
                {personSpending.map(({ person, expenses: exp }) => {
                  const flex = totalExpenses > 0 ? exp / totalExpenses : 1 / personSpending.length;
                  return (
                    <View key={person.id} style={[styles.splitSegment, { flex: Math.max(flex, 0.02), backgroundColor: person.color }]} />
                  );
                })}
              </View>
              <View style={styles.splitPcts}>
                {personSpending.map(({ person, expenses: exp }) => (
                  <Text key={person.id} style={[styles.pctText, { color: person.color }]}>
                    {totalExpenses > 0 ? ((exp / totalExpenses) * 100).toFixed(0) : 0}%
                  </Text>
                ))}
              </View>
            </>
          ) : (
            // Single or no person — show as rows
            personSpending.map(({ person, expenses: exp, income: inc, savings: sav }) => (
              <View key={person.id} style={styles.singlePersonRow}>
                <View style={[styles.personAvatar, { backgroundColor: person.color }]}>
                  <Ionicons name={person.type === "business" ? "business" : "person"} size={14} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.compName}>{person.name}</Text>
                  <Text style={styles.personMeta}>
                    {person.type === "business" ? "Business Account" : "Personal"}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={[styles.compAmt, { color: person.color }]}>₹{exp.toFixed(0)} spent</Text>
                </View>
              </View>
            ))
          )}

          {/* Per-person stats table */}
          {personSpending.length > 0 && (
            <>
              <View style={styles.divider} />
              <View style={styles.personStatsHeader}>
                <Text style={[styles.personStatsLabel, { flex: 2 }]}>Account</Text>
                <Text style={styles.personStatsLabel}>Spent</Text>
                <Text style={styles.personStatsLabel}>Income</Text>
                <Text style={styles.personStatsLabel}>Saved</Text>
              </View>
              {personSpending.map(({ person, expenses: exp, income: inc, savings: sav }) => (
                <View key={person.id} style={styles.personStatsRow}>
                  <View style={[{ flex: 2, flexDirection: "row", alignItems: "center", gap: 6 }]}>
                    <View style={[styles.compDot, { backgroundColor: person.color }]} />
                    <Text style={styles.personStatsName} numberOfLines={1}>{person.name}</Text>
                  </View>
                  <Text style={[styles.personStatVal, { color: Colors.danger }]}>{formatCurrency(exp)}</Text>
                  <Text style={[styles.personStatVal, { color: Colors.success }]}>{formatCurrency(inc)}</Text>
                  <Text style={[styles.personStatVal, { color: Colors.accent }]}>{formatCurrency(sav)}</Text>
                </View>
              ))}
            </>
          )}
        </View>
      </View>

      {/* Spending by Category */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Spending by Category</Text>
        <View style={styles.card}>
          {categoryData.length === 0 ? (
            <Text style={styles.emptyText}>No expenses recorded this month</Text>
          ) : (
            <SimpleBarChart data={categoryData} maxVal={maxCategory} />
          )}
        </View>
      </View>

      {/* Budget Utilization */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Budget Utilization</Text>
        <View style={styles.card}>
          {[
            { label: `Essentials (${settings.essentialsPct}%)`, spent: essentialSpent, budget: essentialsBudget, color: Colors.success },
            { label: `Lifestyle (${settings.lifestylePct}%)`, spent: lifestyleSpent, budget: lifestyleBudget, color: Colors.accent },
          ].map((item) => {
            const pct = Math.min((item.spent / item.budget) * 100, 100);
            const over = item.spent > item.budget;
            return (
              <View key={item.label} style={styles.budgetItem}>
                <View style={styles.budgetHeader}>
                  <Text style={styles.budgetItemLabel}>{item.label}</Text>
                  <Text style={[styles.budgetItemAmt, over && { color: Colors.danger }]}>
                    {formatCurrency(item.spent)} / {formatCurrency(item.budget)}
                  </Text>
                </View>
                <View style={styles.budgetBar}>
                  <View style={[styles.budgetFill, { width: `${pct}%`, backgroundColor: over ? Colors.danger : item.color }]} />
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* Wealth Goal Progress */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Wealth Goal</Text>
        <View style={styles.card}>
          <View style={styles.goalRow}>
            <Text style={styles.goalCurrent}>{formatCurrency(summary?.netWorth || 43000)}</Text>
            <Text style={styles.goalTarget}>of {formatCurrencyFull(settings.goalAmount)}</Text>
          </View>
          <View style={styles.goalBar}>
            <View style={[styles.goalFill, { width: `${Math.min(goalProgress, 100)}%` }]} />
          </View>
          <Text style={styles.goalSubtext}>
            {goalProgress.toFixed(2)}% achieved{monthsToGoal > 0 ? ` · ~${monthsToGoal} months at current savings rate` : " · Goal reached! 🎉"}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, gap: 20 },
  pageTitle: { fontFamily: "Inter_700Bold", fontSize: 24, color: Colors.text },
  section: { gap: 10 },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 17, color: Colors.text },
  alertList: { gap: 8 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  compRow: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 6 },
  compUser: { flexDirection: "row", alignItems: "center", gap: 6 },
  compDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  compName: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.text },
  compAmt: { fontFamily: "Inter_700Bold", fontSize: 13 },
  splitBar: { height: 14, borderRadius: 7, flexDirection: "row", overflow: "hidden" },
  splitSegment: { height: "100%" },
  splitPcts: { flexDirection: "row", justifyContent: "space-between" },
  pctText: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  singlePersonRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  personAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  personMeta: { fontFamily: "Inter_400Regular", fontSize: 11, color: Colors.textSecondary },
  divider: { height: 1, backgroundColor: Colors.border },
  personStatsHeader: { flexDirection: "row", gap: 4 },
  personStatsLabel: { fontFamily: "Inter_500Medium", fontSize: 11, color: Colors.textLight, flex: 1, textAlign: "right" },
  personStatsRow: { flexDirection: "row", gap: 4, alignItems: "center" },
  personStatsName: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.text, flexShrink: 1 },
  personStatVal: { fontFamily: "Inter_600SemiBold", fontSize: 12, flex: 1, textAlign: "right" },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14, color: Colors.textSecondary, textAlign: "center" },
  budgetItem: { gap: 8 },
  budgetHeader: { flexDirection: "row", justifyContent: "space-between" },
  budgetItemLabel: { fontFamily: "Inter_500Medium", fontSize: 14, color: Colors.text },
  budgetItemAmt: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: Colors.textSecondary },
  budgetBar: { height: 10, backgroundColor: Colors.border, borderRadius: 5, overflow: "hidden" },
  budgetFill: { height: "100%", borderRadius: 5 },
  goalRow: { flexDirection: "row", alignItems: "baseline", gap: 6, flexWrap: "wrap" },
  goalCurrent: { fontFamily: "Inter_700Bold", fontSize: 28, color: Colors.text },
  goalTarget: { fontFamily: "Inter_400Regular", fontSize: 15, color: Colors.textSecondary },
  goalBar: { height: 14, backgroundColor: Colors.border, borderRadius: 7, overflow: "hidden" },
  goalFill: { height: "100%", borderRadius: 7, backgroundColor: Colors.primary },
  goalSubtext: { fontFamily: "Inter_400Regular", fontSize: 13, color: Colors.textSecondary },
});
