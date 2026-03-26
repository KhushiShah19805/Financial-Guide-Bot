import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Platform,
  Pressable,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import Colors from "@/constants/colors";
import { useFinance, Transaction } from "@/context/FinanceContext";
import { useSettings } from "@/context/SettingsContext";
import { TransactionRow } from "@/components/ui/TransactionRow";
import { EditTransactionModal } from "@/components/EditTransactionModal";
import { formatCurrency, formatCurrencyFull } from "@/components/ui/FormatCurrency";
import { TransactionType } from "@/context/FinanceContext";
import * as XLSX from "xlsx";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function Reports() {
  const insets = useSafeAreaInsets();
  const { transactions, investments, summary, deleteTransaction } = useFinance();
  const { settings } = useSettings();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear] = useState(now.getFullYear());
  const [isExporting, setIsExporting] = useState(false);
  const [activeFilter, setActiveFilter] = useState<"all" | TransactionType>("all");
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const monthlyTransactions = useMemo(
    () => transactions.filter((t) => {
      const d = new Date(t.date);
      return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
    }),
    [transactions, selectedMonth, selectedYear]
  );

  const filteredTransactions = useMemo(
    () => activeFilter === "all" ? monthlyTransactions : monthlyTransactions.filter((t) => t.type === activeFilter),
    [monthlyTransactions, activeFilter]
  );

  const monthStats = useMemo(() => {
    const income = monthlyTransactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const expenses = monthlyTransactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
    const savings = monthlyTransactions.filter((t) => t.type === "saving").reduce((s, t) => s + t.amount, 0);
    const withReceipts = monthlyTransactions.filter((t) => !!t.receiptUrl).length;
    return { income, expenses, savings, withReceipts };
  }, [monthlyTransactions]);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const monthName = MONTHS[selectedMonth];
      const wb = XLSX.utils.book_new();

      // Sheet 1: Transactions
      const txRows = [
        ["Date", "Amount (₹)", "Type", "Category", "Account", "Payment Mode", "Note", "Receipt"],
        ...monthlyTransactions.map((t) => [
          t.date,
          t.amount,
          t.type,
          t.category,
          t.user,
          t.paymentMode || "",
          t.note || "",
          t.receiptUrl ? "Yes" : "No",
        ]),
      ];
      const txSheet = XLSX.utils.aoa_to_sheet(txRows);
      txSheet["!cols"] = [{ wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 16 }, { wch: 12 }, { wch: 14 }, { wch: 20 }, { wch: 8 }];
      XLSX.utils.book_append_sheet(wb, txSheet, "Transactions");

      // Sheet 2: Investments
      const invRows = [
        ["Name", "Type", "Invested (₹)", "Current Value (₹)", "Return (₹)", "Account", "Note"],
        ...investments.map((inv) => [
          inv.name,
          inv.type,
          inv.investedAmount,
          inv.currentValue,
          inv.currentValue - inv.investedAmount,
          inv.user,
          inv.note || "",
        ]),
      ];
      const invSheet = XLSX.utils.aoa_to_sheet(invRows);
      invSheet["!cols"] = [{ wch: 18 }, { wch: 12 }, { wch: 14 }, { wch: 16 }, { wch: 12 }, { wch: 12 }, { wch: 20 }];
      XLSX.utils.book_append_sheet(wb, invSheet, "Investments");

      // Sheet 3: Summary
      const summaryRows = [
        ["Report", `${settings.appName} — ${monthName} ${selectedYear}`],
        ["Location", settings.location],
        [""],
        ["Monthly Income", monthStats.income],
        ["Monthly Expenses", monthStats.expenses],
        ["Monthly Savings", monthStats.savings],
        [""],
        ["Total Net Worth", summary?.netWorth || 0],
        ["Total Investments", summary?.totalInvestments || 0],
        ["Goal", settings.goalAmount],
        ["Goal Progress (%)", parseFloat((((summary?.netWorth || 0) / settings.goalAmount) * 100).toFixed(2))],
        [""],
        ["Receipts attached", monthStats.withReceipts],
        ["Transactions count", monthlyTransactions.length],
        ...settings.persons.map((p) => {
          const personExpenses = monthlyTransactions.filter((t) => t.user === p.name && t.type === "expense").reduce((s, t) => s + t.amount, 0);
          return [`${p.name} Expenses`, personExpenses];
        }),
      ];
      const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
      summarySheet["!cols"] = [{ wch: 22 }, { wch: 20 }];
      XLSX.utils.book_append_sheet(wb, summarySheet, "Summary");

      const xlsxBase64 = XLSX.write(wb, { type: "base64", bookType: "xlsx" });

      if (Platform.OS === "web") {
        const blob = new Blob([Buffer.from(xlsxBase64, "base64")], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `wealth_${monthName}_${selectedYear}.xlsx`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const fileUri = `${FileSystem.cacheDirectory}wealth_${monthName}_${selectedYear}.xlsx`;
        await FileSystem.writeAsStringAsync(fileUri, xlsxBase64, {
          encoding: FileSystem.EncodingType.Base64,
        });
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(fileUri, {
            mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            dialogTitle: `${settings.appName} — ${monthName} ${selectedYear} Report`,
            UTI: "com.microsoft.excel.xlsx",
          });
        } else {
          Alert.alert("Sharing not available on this device");
        }
      }
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "Could not export report");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: bottomPad + 100 }]}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleRow}>
          <Text style={styles.pageTitle}>Reports</Text>
          <Pressable
            style={({ pressed }) => [styles.exportBtn, pressed && { opacity: 0.7 }]}
            onPress={handleExport}
            disabled={isExporting}
          >
            {isExporting ? (
              <ActivityIndicator color={Colors.primary} size="small" />
            ) : (
              <>
                <Ionicons name="document-text-outline" size={18} color={Colors.primary} />
                <Text style={styles.exportBtnText}>Excel</Text>
              </>
            )}
          </Pressable>
        </View>

        {/* Month Picker */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.monthScroll}>
          {MONTHS.map((month, i) => (
            <Pressable
              key={month}
              style={[styles.monthChip, selectedMonth === i && styles.monthChipActive]}
              onPress={() => { Haptics.selectionAsync(); setSelectedMonth(i); }}
            >
              <Text style={[styles.monthText, selectedMonth === i && styles.monthTextActive]}>
                {month.slice(0, 3)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Month Summary */}
        <View style={styles.summaryRow}>
          {[
            { label: "Income", amount: monthStats.income, color: Colors.success, icon: "arrow-down-circle" as const },
            { label: "Expenses", amount: monthStats.expenses, color: Colors.danger, icon: "arrow-up-circle" as const },
            { label: "Savings", amount: monthStats.savings, color: Colors.accent, icon: "save" as const },
          ].map((item) => (
            <View key={item.label} style={styles.summaryCard}>
              <View style={[styles.summaryIcon, { backgroundColor: item.color + "18" }]}>
                <Ionicons name={item.icon} size={18} color={item.color} />
              </View>
              <Text style={styles.summaryLabel}>{item.label}</Text>
              <Text style={[styles.summaryAmt, { color: item.color }]}>
                {formatCurrency(item.amount)}
              </Text>
            </View>
          ))}
        </View>

        {/* Export hint / receipts badge */}
        <View style={styles.exportHint}>
          <Ionicons name="grid-outline" size={15} color={Colors.primary} />
          <Text style={styles.exportHintText}>
            Export includes Transactions, Investments & Summary sheets
            {monthStats.withReceipts > 0 ? ` · ${monthStats.withReceipts} receipt(s) noted` : ""}
          </Text>
        </View>

        {/* Net Worth Summary */}
        <View style={styles.netWorthCard}>
          <View style={styles.nwRow}>
            <Text style={styles.nwLabel}>Net Worth</Text>
            <Text style={styles.nwAmount}>{formatCurrencyFull(summary?.netWorth || 0)}</Text>
          </View>
          <View style={styles.nwRow}>
            <Text style={styles.nwSubLabel}>Investments</Text>
            <Text style={styles.nwSubAmt}>{formatCurrencyFull(summary?.totalInvestments || 0)}</Text>
          </View>
          <View style={[styles.nwRow, styles.goalProgressRow]}>
            <Text style={styles.nwSubLabel}>Goal Progress</Text>
            <View style={styles.nwProgressBar}>
              <View style={[styles.nwProgressFill, { width: `${Math.min(((summary?.netWorth || 0) / settings.goalAmount) * 100, 100)}%` }]} />
            </View>
            <Text style={styles.nwPct}>
              {(((summary?.netWorth || 0) / settings.goalAmount) * 100).toFixed(1)}%
            </Text>
          </View>
        </View>

        {/* Investments */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Investments</Text>
          {investments.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="trending-up-outline" size={32} color={Colors.textLight} />
              <Text style={styles.emptyText}>No investments tracked yet</Text>
            </View>
          ) : (
            <View style={styles.card}>
              {investments.map((inv, i) => (
                <View key={inv.id}>
                  <View style={styles.invRow}>
                    <View style={styles.invIcon}>
                      <Ionicons name="trending-up" size={16} color={Colors.accent} />
                    </View>
                    <View style={styles.invInfo}>
                      <Text style={styles.invName}>{inv.name}</Text>
                      <Text style={styles.invType}>{inv.type.replace("_", " ").toUpperCase()} · {inv.user}</Text>
                    </View>
                    <View style={styles.invAmts}>
                      <Text style={styles.invCurrent}>{formatCurrency(inv.currentValue)}</Text>
                      <Text style={[styles.invReturn, { color: inv.currentValue >= inv.investedAmount ? Colors.success : Colors.danger }]}>
                        {inv.currentValue >= inv.investedAmount ? "+" : ""}
                        {formatCurrency(inv.currentValue - inv.investedAmount)}
                      </Text>
                    </View>
                  </View>
                  {i < investments.length - 1 && <View style={styles.divider} />}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Transaction Filter + List */}
        <View style={styles.section}>
          <View style={styles.filterHeader}>
            <Text style={styles.sectionTitle}>Transactions</Text>
            <Text style={styles.txCount}>{filteredTransactions.length} entries</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            {(["all", "expense", "income", "saving"] as const).map((f) => (
              <Pressable
                key={f}
                style={[styles.filterChip, activeFilter === f && styles.filterChipActive]}
                onPress={() => { Haptics.selectionAsync(); setActiveFilter(f); }}
              >
                <Text style={[styles.filterText, activeFilter === f && styles.filterTextActive]}>
                  {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {filteredTransactions.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="receipt-outline" size={32} color={Colors.textLight} />
              <Text style={styles.emptyText}>No transactions for this period</Text>
            </View>
          ) : (
            <View style={styles.txList}>
              {filteredTransactions.map((tx, i) => (
                <View key={tx.id}>
                  <TransactionRow transaction={tx} onDelete={deleteTransaction} onEdit={setEditingTx} />
                  {i < filteredTransactions.length - 1 && <View style={styles.divider} />}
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
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pageTitle: { fontFamily: "Inter_700Bold", fontSize: 24, color: Colors.text },
  exportBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.success + "18",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.success + "40",
  },
  exportBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.primary },
  monthScroll: { gap: 8, paddingRight: 16 },
  monthChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  monthChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  monthText: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.textSecondary },
  monthTextActive: { color: "#FFFFFF" },
  summaryRow: { flexDirection: "row", gap: 10 },
  summaryCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    gap: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  summaryIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  summaryLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: Colors.textSecondary },
  summaryAmt: { fontFamily: "Inter_700Bold", fontSize: 16 },
  exportHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.primary + "10",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  exportHintText: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.primary, flex: 1 },
  netWorthCard: { backgroundColor: Colors.primary, borderRadius: 20, padding: 20, gap: 12 },
  nwRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  nwLabel: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "rgba(255,255,255,0.8)" },
  nwAmount: { fontFamily: "Inter_700Bold", fontSize: 24, color: "#FFFFFF" },
  nwSubLabel: { fontFamily: "Inter_400Regular", fontSize: 13, color: "rgba(255,255,255,0.7)" },
  nwSubAmt: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "rgba(255,255,255,0.9)" },
  goalProgressRow: { gap: 8 },
  nwProgressBar: { flex: 1, height: 8, backgroundColor: "rgba(255,255,255,0.2)", borderRadius: 4, overflow: "hidden" },
  nwProgressFill: { height: "100%", backgroundColor: Colors.accentGold, borderRadius: 4 },
  nwPct: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: Colors.accentGold, minWidth: 42, textAlign: "right" },
  section: { gap: 10 },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 17, color: Colors.text },
  filterHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  txCount: { fontFamily: "Inter_400Regular", fontSize: 13, color: Colors.textSecondary },
  filterRow: { gap: 8, paddingRight: 16 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.textSecondary },
  filterTextActive: { color: "#FFFFFF" },
  card: { backgroundColor: Colors.surface, borderRadius: 16, overflow: "hidden", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  invRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  invIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: Colors.accent + "18", alignItems: "center", justifyContent: "center" },
  invInfo: { flex: 1 },
  invName: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.text },
  invType: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  invAmts: { alignItems: "flex-end" },
  invCurrent: { fontFamily: "Inter_700Bold", fontSize: 14, color: Colors.text },
  invReturn: { fontFamily: "Inter_500Medium", fontSize: 12, marginTop: 2 },
  txList: { backgroundColor: Colors.surface, borderRadius: 16, overflow: "hidden", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  divider: { height: 1, backgroundColor: Colors.border, marginLeft: 68 },
  emptyCard: { backgroundColor: Colors.surface, borderRadius: 16, padding: 32, alignItems: "center", gap: 10, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 1 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14, color: Colors.textSecondary },
});
