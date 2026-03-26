import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  Pressable,
  Alert,
  Image,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { Transaction, TransactionType, useFinance } from "@/context/FinanceContext";
import { useSettings } from "@/context/SettingsContext";

const TYPES: { key: TransactionType; label: string; color: string }[] = [
  { key: "expense", label: "Expense", color: Colors.danger },
  { key: "income", label: "Income", color: Colors.success },
  { key: "saving", label: "Saving", color: Colors.accent },
];

const PAYMENT_MODES = ["UPI", "Cash", "Card", "Net Banking", "Auto Debit"];

interface EditTransactionModalProps {
  transaction: Transaction | null;
  visible: boolean;
  onClose: () => void;
}

export function EditTransactionModal({ transaction, visible, onClose }: EditTransactionModalProps) {
  const insets = useSafeAreaInsets();
  const { updateTransaction, deleteTransaction } = useFinance();
  const { settings } = useSettings();

  const [amount, setAmount] = useState("");
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedType, setSelectedType] = useState<TransactionType>("expense");
  const [selectedCategory, setSelectedCategory] = useState("Groceries");
  const [selectedPayment, setSelectedPayment] = useState("UPI");
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");
  const [receiptUri, setReceiptUri] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (transaction) {
      setAmount(transaction.amount.toString());
      setSelectedUser(transaction.user);
      setSelectedType(transaction.type);
      setSelectedCategory(transaction.category);
      setSelectedPayment(transaction.paymentMode || "UPI");
      setNote(transaction.note || "");
      setDate(transaction.date);
      setReceiptUri(transaction.receiptUrl || undefined);
    }
  }, [transaction]);

  const currentCategories = settings.categories[selectedType] || [];

  const handleTypeChange = (type: TransactionType) => {
    setSelectedType(type);
    const cats = settings.categories[type] || [];
    if (!cats.includes(selectedCategory)) {
      setSelectedCategory(cats[0] || "Other");
    }
  };

  const handlePickReceipt = async () => {
    if (Platform.OS === "web") {
      Alert.alert("Receipt upload is only available on mobile devices.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setReceiptUri(result.assets[0].uri);
    }
  };

  const handleCameraReceipt = async () => {
    if (Platform.OS === "web") {
      Alert.alert("Camera is only available on mobile devices.");
      return;
    }
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission required", "Camera access is needed to take receipt photos.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setReceiptUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount");
      return;
    }
    if (!transaction) return;

    try {
      setIsSaving(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await updateTransaction(transaction.id, {
        amount: parsedAmount,
        category: selectedCategory,
        user: selectedUser,
        type: selectedType,
        paymentMode: selectedPayment,
        note: note.trim() || undefined,
        date,
        receiptUrl: receiptUri,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClose();
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", "Could not save changes. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    if (!transaction) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Alert.alert("Delete Transaction", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteTransaction(transaction.id);
          onClose();
        },
      },
    ]);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container]}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: topPad + 8 }]}>
          <Pressable onPress={onClose} style={styles.cancelBtn}>
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </Pressable>
          <Text style={styles.headerTitle}>Edit Transaction</Text>
          <Pressable onPress={handleDelete} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={20} color={Colors.danger} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Amount */}
          <View style={styles.amountCard}>
            <Text style={styles.amountLabel}>Amount (₹)</Text>
            <View style={styles.amountRow}>
              <Text style={styles.rupee}>₹</Text>
              <TextInput
                style={styles.amountInput}
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={Colors.textLight}
                returnKeyType="done"
                maxLength={10}
              />
            </View>
          </View>

          {/* User */}
          <View style={styles.section}>
            <Text style={styles.label}>Who paid?</Text>
            <View style={styles.pillRow}>
              {settings.persons.map((p) => {
                const isActive = selectedUser === p.name;
                return (
                  <Pressable
                    key={p.id}
                    style={[styles.pill, isActive && { backgroundColor: p.color, borderColor: p.color }, !isActive && { borderColor: Colors.border }]}
                    onPress={() => { Haptics.selectionAsync(); setSelectedUser(p.name); }}
                  >
                    <Text style={[styles.pillText, isActive && { color: "#fff" }]}>{p.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Type */}
          <View style={styles.section}>
            <Text style={styles.label}>Type</Text>
            <View style={styles.pillRow}>
              {TYPES.map((t) => {
                const isActive = selectedType === t.key;
                return (
                  <Pressable
                    key={t.key}
                    style={[styles.pill, styles.pillFlex, isActive && { backgroundColor: t.color, borderColor: t.color }, !isActive && { borderColor: Colors.border }]}
                    onPress={() => { Haptics.selectionAsync(); handleTypeChange(t.key); }}
                  >
                    <Text style={[styles.pillText, isActive && { color: "#fff" }]}>{t.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Category */}
          <View style={styles.section}>
            <Text style={styles.label}>Category</Text>
            <View style={styles.catGrid}>
              {currentCategories.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    style={[styles.catChip, isActive && { backgroundColor: Colors.primary, borderColor: Colors.primary }, !isActive && { borderColor: Colors.border, backgroundColor: Colors.surface }]}
                    onPress={() => { Haptics.selectionAsync(); setSelectedCategory(cat); }}
                  >
                    <Text style={[styles.catText, isActive && { color: "#fff" }]}>{cat}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Payment Mode */}
          <View style={styles.section}>
            <Text style={styles.label}>Payment Mode</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 16 }}>
              {PAYMENT_MODES.map((mode) => {
                const isActive = selectedPayment === mode;
                return (
                  <Pressable
                    key={mode}
                    style={[styles.pill, isActive && { backgroundColor: Colors.primaryLight, borderColor: Colors.primaryLight }, !isActive && { borderColor: Colors.border }]}
                    onPress={() => { Haptics.selectionAsync(); setSelectedPayment(mode); }}
                  >
                    <Text style={[styles.pillText, isActive && { color: "#fff" }]}>{mode}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Date */}
          <View style={styles.section}>
            <Text style={styles.label}>Date</Text>
            <View style={styles.inputCard}>
              <Ionicons name="calendar-outline" size={18} color={Colors.textSecondary} />
              <TextInput
                style={styles.textInput}
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={Colors.textLight}
              />
            </View>
          </View>

          {/* Note */}
          <View style={styles.section}>
            <Text style={styles.label}>Note</Text>
            <View style={styles.inputCard}>
              <Ionicons name="create-outline" size={18} color={Colors.textSecondary} />
              <TextInput
                style={[styles.textInput, { minHeight: 40 }]}
                value={note}
                onChangeText={setNote}
                placeholder="Add a note..."
                placeholderTextColor={Colors.textLight}
                multiline
              />
            </View>
          </View>

          {/* Receipt */}
          <View style={styles.section}>
            <Text style={styles.label}>Receipt</Text>
            {receiptUri ? (
              <View style={styles.receiptPreview}>
                <Image source={{ uri: receiptUri }} style={styles.receiptImg} resizeMode="cover" />
                <Pressable style={styles.removeReceipt} onPress={() => setReceiptUri(undefined)}>
                  <Ionicons name="close-circle" size={24} color={Colors.danger} />
                </Pressable>
              </View>
            ) : (
              <View style={styles.receiptBtns}>
                <Pressable style={styles.receiptBtn} onPress={handleCameraReceipt}>
                  <Ionicons name="camera-outline" size={20} color={Colors.primary} />
                  <Text style={styles.receiptBtnText}>Camera</Text>
                </Pressable>
                <Pressable style={styles.receiptBtn} onPress={handlePickReceipt}>
                  <Ionicons name="image-outline" size={20} color={Colors.primary} />
                  <Text style={styles.receiptBtnText}>Gallery</Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* Save Button */}
          <Pressable
            style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.85 }]}
            onPress={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={20} color="#fff" />
                <Text style={styles.saveBtnText}>Save Changes</Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 17, color: Colors.text },
  cancelBtn: { padding: 8, borderRadius: 20, backgroundColor: Colors.background },
  deleteBtn: { padding: 8, borderRadius: 20, backgroundColor: Colors.danger + "15" },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 20, paddingBottom: 40 },
  amountCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  amountLabel: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.textSecondary },
  amountRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  rupee: { fontFamily: "Inter_700Bold", fontSize: 32, color: Colors.text },
  amountInput: { fontFamily: "Inter_700Bold", fontSize: 40, color: Colors.text, flex: 1, padding: 0 },
  section: { gap: 10 },
  label: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.text },
  pillRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  pill: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 24, borderWidth: 1.5, backgroundColor: "transparent" },
  pillFlex: { flex: 1, alignItems: "center" },
  pillText: { fontFamily: "Inter_500Medium", fontSize: 14, color: Colors.text },
  catGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5 },
  catText: { fontFamily: "Inter_400Regular", fontSize: 13, color: Colors.text },
  inputCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  textInput: { fontFamily: "Inter_400Regular", fontSize: 15, color: Colors.text, flex: 1, padding: 0 },
  receiptPreview: { position: "relative", borderRadius: 12, overflow: "hidden" },
  receiptImg: { width: "100%", height: 180, borderRadius: 12 },
  removeReceipt: { position: "absolute", top: 8, right: 8 },
  receiptBtns: { flexDirection: "row", gap: 12 },
  receiptBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderStyle: "dashed",
    backgroundColor: Colors.primary + "08",
  },
  receiptBtnText: { fontFamily: "Inter_500Medium", fontSize: 14, color: Colors.primary },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
    marginTop: 8,
  },
  saveBtnText: { fontFamily: "Inter_700Bold", fontSize: 16, color: "#FFFFFF" },
});
