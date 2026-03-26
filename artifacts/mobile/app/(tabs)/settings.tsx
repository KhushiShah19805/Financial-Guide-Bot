import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  Pressable,
  Alert,
  Modal,
  Platform,
  Switch,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useSettings, Person, Categories } from "@/context/SettingsContext";

const PERSON_COLORS = ["#E91E8C", "#2196F3", "#FF6B35", "#9B59B6", "#1ABC9C", "#E67E22", "#E74C3C", "#27AE60"];

type TxType = keyof Categories;

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

function SettingRow({ icon, label, value, onPress, danger }: {
  icon: string; label: string; value?: string; onPress?: () => void; danger?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.settingRow, pressed && { opacity: 0.7 }]}
      onPress={onPress}
    >
      <View style={[styles.settingIcon, { backgroundColor: (danger ? Colors.danger : Colors.primary) + "15" }]}>
        <Ionicons name={icon as any} size={18} color={danger ? Colors.danger : Colors.primary} />
      </View>
      <Text style={[styles.settingLabel, danger && { color: Colors.danger }]}>{label}</Text>
      <View style={styles.settingRight}>
        {value ? <Text style={styles.settingValue} numberOfLines={1}>{value}</Text> : null}
        <Ionicons name="chevron-forward" size={16} color={Colors.textLight} />
      </View>
    </Pressable>
  );
}

interface PersonModalProps {
  visible: boolean;
  person: Person | null;
  onClose: () => void;
  onSave: (data: Omit<Person, "id">) => void;
  onRemove?: () => void;
}

function PersonModal({ visible, person, onClose, onSave, onRemove }: PersonModalProps) {
  const [name, setName] = useState(person?.name || "");
  const [type, setType] = useState<"person" | "business">(person?.type || "person");
  const [initialSavings, setInitialSavings] = useState(person?.initialSavings?.toString() || "0");
  const [color, setColor] = useState(person?.color || PERSON_COLORS[0]);
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  React.useEffect(() => {
    if (visible && person) {
      setName(person.name); setType(person.type);
      setInitialSavings(person.initialSavings?.toString() || "0");
      setColor(person.color);
    } else if (visible && !person) {
      setName(""); setType("person"); setInitialSavings("0"); setColor(PERSON_COLORS[0]);
    }
  }, [visible, person]);

  const handleSave = () => {
    if (!name.trim()) { Alert.alert("Name required"); return; }
    onSave({ name: name.trim(), type, initialSavings: parseFloat(initialSavings) || 0, color });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <View style={[styles.modalHeader, { paddingTop: topPad + 8 }]}>
          <Pressable onPress={onClose} style={styles.cancelBtn}>
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </Pressable>
          <Text style={styles.modalTitle}>{person ? "Edit Account" : "Add Account"}</Text>
          {person && onRemove ? (
            <Pressable onPress={() => { onClose(); setTimeout(onRemove, 400); }} style={styles.deleteModalBtn}>
              <Ionicons name="trash-outline" size={20} color={Colors.danger} />
            </Pressable>
          ) : <View style={{ width: 36 }} />}
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 20 }}>
          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>Name</Text>
            <View style={styles.inputCard}>
              <Ionicons name="person-outline" size={18} color={Colors.textSecondary} />
              <TextInput style={styles.textInput} value={name} onChangeText={setName} placeholder="Name..." placeholderTextColor={Colors.textLight} />
            </View>
          </View>
          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>Account Type</Text>
            <View style={styles.pillRow}>
              {(["person", "business"] as const).map((t) => (
                <Pressable key={t} style={[styles.pill, type === t && { backgroundColor: Colors.primary, borderColor: Colors.primary }, type !== t && { borderColor: Colors.border }]}
                  onPress={() => { Haptics.selectionAsync(); setType(t); }}>
                  <Ionicons name={t === "business" ? "business-outline" : "person-outline"} size={14} color={type === t ? "#fff" : Colors.text} />
                  <Text style={[styles.pillText, type === t && { color: "#fff" }]}>{t === "business" ? "Business" : "Person"}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>Initial Savings (₹)</Text>
            <View style={styles.inputCard}>
              <Text style={styles.rupeeSmall}>₹</Text>
              <TextInput style={styles.textInput} value={initialSavings} onChangeText={setInitialSavings} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={Colors.textLight} />
            </View>
          </View>
          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>Color</Text>
            <View style={styles.colorGrid}>
              {PERSON_COLORS.map((c) => (
                <Pressable key={c} style={[styles.colorDot, { backgroundColor: c }, color === c && styles.colorDotActive]}
                  onPress={() => { Haptics.selectionAsync(); setColor(c); }}>
                  {color === c && <Ionicons name="checkmark" size={16} color="#fff" />}
                </Pressable>
              ))}
            </View>
          </View>
          <Pressable style={styles.saveBtn} onPress={handleSave}>
            <Ionicons name="checkmark-circle" size={20} color="#fff" />
            <Text style={styles.saveBtnText}>{person ? "Update Account" : "Add Account"}</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

interface CategoryModalProps {
  visible: boolean;
  txType: TxType;
  categories: string[];
  onClose: () => void;
  onAdd: (name: string) => void;
  onRemove: (name: string) => void;
}

function CategoryModal({ visible, txType, categories, onClose, onAdd, onRemove }: CategoryModalProps) {
  const [newCat, setNewCat] = useState("");
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const TYPE_LABEL = { expense: "Expense", income: "Income", saving: "Saving" };
  const TYPE_COLOR = { expense: Colors.danger, income: Colors.success, saving: Colors.accent };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <View style={[styles.modalHeader, { paddingTop: topPad + 8 }]}>
          <Pressable onPress={onClose} style={styles.cancelBtn}>
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </Pressable>
          <Text style={styles.modalTitle}>{TYPE_LABEL[txType]} Categories</Text>
          <View style={{ width: 36 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
          {/* Add new category */}
          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>Add Category</Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={[styles.inputCard, { flex: 1 }]}>
                <Ionicons name="add-circle-outline" size={18} color={Colors.textSecondary} />
                <TextInput
                  style={styles.textInput}
                  value={newCat}
                  onChangeText={setNewCat}
                  placeholder="Category name..."
                  placeholderTextColor={Colors.textLight}
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    if (newCat.trim()) { onAdd(newCat.trim()); setNewCat(""); }
                  }}
                />
              </View>
              <Pressable
                style={[styles.addCatBtn, { backgroundColor: TYPE_COLOR[txType] }]}
                onPress={() => {
                  if (newCat.trim()) { onAdd(newCat.trim()); setNewCat(""); }
                }}
              >
                <Ionicons name="add" size={22} color="#fff" />
              </Pressable>
            </View>
          </View>

          {/* Existing categories */}
          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>Current Categories ({categories.length})</Text>
            <View style={styles.catList}>
              {categories.map((cat) => (
                <View key={cat} style={styles.catItem}>
                  <View style={[styles.catDot, { backgroundColor: TYPE_COLOR[txType] }]} />
                  <Text style={styles.catItemText}>{cat}</Text>
                  <Pressable
                    onPress={() => {
                      Alert.alert("Remove Category", `Remove "${cat}"?`, [
                        { text: "Cancel", style: "cancel" },
                        { text: "Remove", style: "destructive", onPress: () => onRemove(cat) },
                      ]);
                    }}
                    style={styles.catRemoveBtn}
                  >
                    <Ionicons name="close-circle" size={20} color={Colors.danger} />
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

export default function Settings() {
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, addPerson, updatePerson, removePerson, addCategory, removeCategory, resetSettings } = useSettings();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  const [personModal, setPersonModal] = useState<{ visible: boolean; person: Person | null }>({ visible: false, person: null });
  const [catModal, setCatModal] = useState<{ visible: boolean; txType: TxType }>({ visible: false, txType: "expense" });
  const [editingField, setEditingField] = useState<string | null>(null);
  const [tempValues, setTempValues] = useState({
    essentialsPct: settings.essentialsPct.toString(),
    lifestylePct: settings.lifestylePct.toString(),
    investmentPct: settings.investmentPct.toString(),
    goalAmount: settings.goalAmount.toString(),
    monthlyIncome: settings.monthlyIncome.toString(),
    appName: settings.appName,
    location: settings.location,
  });

  const bufferPct = 100 - settings.essentialsPct - settings.lifestylePct - settings.investmentPct;

  const handleSaveField = async (field: keyof typeof tempValues) => {
    const val = tempValues[field];
    if (["essentialsPct", "lifestylePct", "investmentPct"].includes(field)) {
      const num = parseInt(val);
      if (isNaN(num) || num < 0 || num > 100) { Alert.alert("Invalid percentage"); return; }
      await updateSettings({ [field]: num });
    } else if (["goalAmount", "monthlyIncome"].includes(field)) {
      const num = parseFloat(val);
      if (isNaN(num) || num <= 0) { Alert.alert("Invalid amount"); return; }
      await updateSettings({ [field]: num });
    } else {
      await updateSettings({ [field]: val });
    }
    setEditingField(null);
  };

  function InlineEditRow({ field, label, icon, prefix = "", suffix = "" }: {
    field: keyof typeof tempValues; label: string; icon: string; prefix?: string; suffix?: string;
  }) {
    const isEditing = editingField === field;
    const rawVal = (settings as any)[field];
    const displayVal = prefix + (["goalAmount", "monthlyIncome"].includes(field)
      ? Number(rawVal).toLocaleString("en-IN") : rawVal) + suffix;

    return (
      <View style={styles.inlineRow}>
        <View style={[styles.settingIcon, { backgroundColor: Colors.primary + "15" }]}>
          <Ionicons name={icon as any} size={18} color={Colors.primary} />
        </View>
        <Text style={styles.settingLabel}>{label}</Text>
        {isEditing ? (
          <View style={styles.inlineEdit}>
            <TextInput
              style={styles.inlineInput}
              value={tempValues[field]}
              onChangeText={(v) => setTempValues((prev) => ({ ...prev, [field]: v }))}
              keyboardType={["goalAmount", "monthlyIncome", "essentialsPct", "lifestylePct", "investmentPct"].includes(field) ? "decimal-pad" : "default"}
              autoFocus
              selectTextOnFocus
            />
            <Pressable onPress={() => handleSaveField(field)} style={styles.inlineSave}>
              <Ionicons name="checkmark" size={18} color="#fff" />
            </Pressable>
            <Pressable onPress={() => setEditingField(null)} style={styles.inlineCancel}>
              <Ionicons name="close" size={18} color={Colors.textSecondary} />
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={() => {
            setTempValues((prev) => ({ ...prev, [field]: rawVal?.toString() || "" }));
            setEditingField(field);
          }} style={styles.editableValue}>
            <Text style={styles.settingValue}>{displayVal}</Text>
            <Ionicons name="pencil-outline" size={14} color={Colors.primary} />
          </Pressable>
        )}
      </View>
    );
  }

  const TYPE_INFO: { key: TxType; label: string; icon: string; color: string }[] = [
    { key: "expense", label: "Expense Categories", icon: "arrow-up-circle-outline", color: Colors.danger },
    { key: "income", label: "Income Categories", icon: "arrow-down-circle-outline", color: Colors.success },
    { key: "saving", label: "Saving Categories", icon: "save-outline", color: Colors.accent },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: bottomPad + 100 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageTitle}>Settings</Text>

      {/* Profile */}
      <View style={styles.card}>
        <SectionHeader title="Profile" />
        <InlineEditRow field="appName" label="App Name" icon="heart-outline" />
        <View style={styles.divider} />
        <InlineEditRow field="location" label="Location" icon="location-outline" />
      </View>

      {/* Budget Framework */}
      <View style={styles.card}>
        <SectionHeader title="Budget Framework" />
        <Text style={styles.cardSubtitle}>Buffer = {bufferPct}% (auto-calculated)</Text>
        <InlineEditRow field="essentialsPct" label="Essentials" icon="home-outline" suffix="%" />
        <View style={styles.divider} />
        <InlineEditRow field="lifestylePct" label="Lifestyle" icon="restaurant-outline" suffix="%" />
        <View style={styles.divider} />
        <InlineEditRow field="investmentPct" label="Investment" icon="trending-up-outline" suffix="%" />
        <View style={styles.divider} />
        <View style={styles.inlineRow}>
          <View style={[styles.settingIcon, { backgroundColor: Colors.textLight + "20" }]}>
            <Ionicons name="shield-outline" size={18} color={Colors.textSecondary} />
          </View>
          <Text style={styles.settingLabel}>Buffer</Text>
          <Text style={[styles.settingValue, { color: bufferPct < 0 ? Colors.danger : Colors.textSecondary }]}>{bufferPct}%</Text>
        </View>
      </View>

      {/* Financial Goals */}
      <View style={styles.card}>
        <SectionHeader title="Financial Goals" />
        <InlineEditRow field="goalAmount" label="Target Amount" icon="trophy-outline" prefix="₹" />
        <View style={styles.divider} />
        <InlineEditRow field="monthlyIncome" label="Monthly Income" icon="cash-outline" prefix="₹" />
      </View>

      {/* Categories */}
      <View style={styles.card}>
        <SectionHeader title="Categories" />
        <Text style={styles.cardSubtitle}>Tap to add or remove categories per transaction type</Text>
        {TYPE_INFO.map((t, i) => (
          <React.Fragment key={t.key}>
            {i > 0 && <View style={styles.divider} />}
            <Pressable
              style={styles.settingRow}
              onPress={() => setCatModal({ visible: true, txType: t.key })}
            >
              <View style={[styles.settingIcon, { backgroundColor: t.color + "15" }]}>
                <Ionicons name={t.icon as any} size={18} color={t.color} />
              </View>
              <Text style={styles.settingLabel}>{t.label}</Text>
              <View style={styles.settingRight}>
                <Text style={styles.settingValue}>{settings.categories[t.key].length} items</Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.textLight} />
              </View>
            </Pressable>
          </React.Fragment>
        ))}
      </View>

      {/* Accounts */}
      <View style={styles.card}>
        <SectionHeader title="Accounts" />
        <Text style={styles.cardSubtitle}>Track savings per person or business</Text>
        {settings.persons.map((p, i) => (
          <React.Fragment key={p.id}>
            {i > 0 && <View style={styles.divider} />}
            <Pressable style={styles.personRow} onPress={() => setPersonModal({ visible: true, person: p })}>
              <View style={[styles.personAvatar, { backgroundColor: p.color }]}>
                <Ionicons name={p.type === "business" ? "business" : "person"} size={16} color="#fff" />
              </View>
              <View style={styles.personInfo}>
                <Text style={styles.personName}>{p.name}</Text>
                <Text style={styles.personMeta}>
                  {p.type === "business" ? "Business" : "Person"} · ₹{(p.initialSavings || 0).toLocaleString("en-IN")} initial
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={Colors.textLight} />
            </Pressable>
          </React.Fragment>
        ))}
        <View style={styles.divider} />
        <Pressable style={styles.addPersonBtn} onPress={() => setPersonModal({ visible: true, person: null })}>
          <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
          <Text style={styles.addPersonText}>Add Account</Text>
        </Pressable>
      </View>

      {/* App Preferences */}
      <View style={styles.card}>
        <SectionHeader title="App Preferences" />
        <View style={styles.settingRow}>
          <View style={[styles.settingIcon, { backgroundColor: Colors.primary + "15" }]}>
            <Ionicons name="notifications-outline" size={18} color={Colors.primary} />
          </View>
          <Text style={styles.settingLabel}>Notifications</Text>
          <Switch
            value={settings.notificationsEnabled}
            onValueChange={(v) => updateSettings({ notificationsEnabled: v })}
            trackColor={{ true: Colors.primary, false: Colors.border }}
            thumbColor="#fff"
          />
        </View>
        <View style={styles.divider} />
        <SettingRow icon="information-circle-outline" label="About" value="v1.0 · Couple Wealth Builder" />
      </View>

      {/* Danger Zone */}
      <View style={styles.card}>
        <SectionHeader title="Danger Zone" />
        <SettingRow
          icon="refresh-outline"
          label="Reset Settings to Default"
          danger
          onPress={() =>
            Alert.alert("Reset Settings", "Transactions won't be deleted. Only settings reset.", [
              { text: "Cancel", style: "cancel" },
              { text: "Reset", style: "destructive", onPress: resetSettings },
            ])
          }
        />
      </View>

      {/* Person Modal */}
      <PersonModal
        visible={personModal.visible}
        person={personModal.person}
        onClose={() => setPersonModal({ visible: false, person: null })}
        onSave={(data) => {
          if (personModal.person) { updatePerson(personModal.person.id, data); }
          else { addPerson(data); }
        }}
        onRemove={personModal.person ? () => {
          Alert.alert("Remove Account", `Remove "${personModal.person?.name}"?`, [
            { text: "Cancel", style: "cancel" },
            { text: "Remove", style: "destructive", onPress: () => removePerson(personModal.person!.id) },
          ]);
        } : undefined}
      />

      {/* Category Modal */}
      <CategoryModal
        visible={catModal.visible}
        txType={catModal.txType}
        categories={settings.categories[catModal.txType]}
        onClose={() => setCatModal({ visible: false, txType: "expense" })}
        onAdd={(name) => addCategory(catModal.txType, name)}
        onRemove={(name) => removeCategory(catModal.txType, name)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, gap: 16 },
  pageTitle: { fontFamily: "Inter_700Bold", fontSize: 24, color: Colors.text },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  sectionHeader: {
    fontFamily: "Inter_700Bold",
    fontSize: 13,
    color: Colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  cardSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textLight,
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  divider: { height: 1, backgroundColor: Colors.border, marginLeft: 56 },
  settingRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  inlineRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  settingIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  settingLabel: { fontFamily: "Inter_500Medium", fontSize: 15, color: Colors.text, flex: 1 },
  settingRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  settingValue: { fontFamily: "Inter_400Regular", fontSize: 14, color: Colors.textSecondary, maxWidth: 120 },
  editableValue: { flexDirection: "row", alignItems: "center", gap: 6 },
  inlineEdit: { flexDirection: "row", alignItems: "center", gap: 6 },
  inlineInput: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    color: Colors.text,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 80,
    textAlign: "right",
  },
  inlineSave: { backgroundColor: Colors.primary, borderRadius: 8, padding: 6 },
  inlineCancel: { backgroundColor: Colors.border, borderRadius: 8, padding: 6 },
  personRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  personAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  personInfo: { flex: 1 },
  personName: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: Colors.text },
  personMeta: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  addPersonBtn: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 14 },
  addPersonText: { fontFamily: "Inter_500Medium", fontSize: 15, color: Colors.primary },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: { fontFamily: "Inter_700Bold", fontSize: 17, color: Colors.text },
  cancelBtn: { padding: 8, borderRadius: 20, backgroundColor: Colors.background, width: 36, alignItems: "center" },
  deleteModalBtn: { padding: 8, borderRadius: 20, backgroundColor: Colors.danger + "15", width: 36, alignItems: "center" },
  formGroup: { gap: 8 },
  formLabel: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.text },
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
  rupeeSmall: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.text },
  pillRow: { flexDirection: "row", gap: 10 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1.5,
    backgroundColor: "transparent",
    flex: 1,
    justifyContent: "center",
  },
  pillText: { fontFamily: "Inter_500Medium", fontSize: 14, color: Colors.text },
  colorGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  colorDot: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  colorDotActive: { borderWidth: 3, borderColor: "#000" },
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
  },
  saveBtnText: { fontFamily: "Inter_700Bold", fontSize: 16, color: "#FFFFFF" },
  catList: { gap: 8 },
  catItem: {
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
  catDot: { width: 8, height: 8, borderRadius: 4 },
  catItemText: { fontFamily: "Inter_400Regular", fontSize: 15, color: Colors.text, flex: 1 },
  catRemoveBtn: { padding: 2 },
  addCatBtn: {
    width: 50,
    height: 50,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
