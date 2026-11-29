import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
  Linking,
  ScrollView,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@sajjad_ro_subscribers_v1';

export default function App() {
  const [subscribers, setSubscribers] = useState([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [cycleDays, setCycleDays] = useState(30);
  const [debt, setDebt] = useState('');
  const [notes, setNotes] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'due' | 'debt'
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    loadSubscribers();
  }, []);

  useEffect(() => {
    saveSubscribers(subscribers);
  }, [subscribers]);

  const loadSubscribers = async () => {
    try {
      const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
      if (jsonValue != null) {
        setSubscribers(JSON.parse(jsonValue));
      }
    } catch (e) {
      Alert.alert('خطأ', 'تعذر تحميل بيانات المشتركين');
    }
  };

  const saveSubscribers = async (data) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      Alert.alert('خطأ', 'تعذر حفظ التغييرات محلياً');
    }
  };

  const addDaysToDate = (baseDateStr, days) => {
    const base = baseDateStr ? new Date(baseDateStr) : new Date();
    const result = new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
    return result.toISOString();
  };

  const formatDateArabic = (isoString) => {
    if (!isoString) return '—';
    const d = new Date(isoString);
    return d.toLocaleDateString('ar-IQ', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  const getRemainingDays = (dueDateIso) => {
    if (!dueDateIso) return 0;
    const now = new Date();
    const due = new Date(dueDateIso);
    const diffMs = due.setHours(0, 0, 0, 0) - now.setHours(0, 0, 0, 0);
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  };

  const normalizePhoneForWhatsApp = (rawPhone) => {
    let cleaned = (rawPhone || '').replace(/[^\d]/g, '');
    if (cleaned.startsWith('07')) {
      cleaned = '964' + cleaned.slice(1);
    } else if (cleaned.startsWith('7') && cleaned.length === 10) {
      cleaned = '964' + cleaned;
    }
    return cleaned;
  };

  const handleSaveSubscriber = () => {
    if (!name.trim()) {
      Alert.alert('تنبيه', 'يرجى إدخال اسم المشترك');
      return;
    }

    const parsedDebt = parseFloat(debt) || 0;
    const nowIso = new Date().toISOString();

    if (editingId) {
      setSubscribers((prev) =>
        prev.map((item) => {
          if (item.id !== editingId) return item;
          const cycleChanged = item.cycleDays !== cycleDays;
          const nextDue = cycleChanged ? addDaysToDate(nowIso, cycleDays) : item.dueDate;
          return {
            ...item,
            name: name.trim(),
            phone: phone.trim(),
            cycleDays,
            dueDate: nextDue,
            debt: parsedDebt,
            notes: notes.trim(),
          };
        })
      );
      setEditingId(null);
    } else {
      const newSub = {
        id: Date.now().toString(),
        name: name.trim(),
        phone: phone.trim(),
        cycleDays,
        startDate: nowIso,
        dueDate: addDaysToDate(nowIso, cycleDays),
        debt: parsedDebt,
        notes: notes.trim(),
      };
      setSubscribers((prev) => [newSub, ...prev]);
    }

    setName('');
    setPhone('');
    setCycleDays(30);
    setDebt('');
    setNotes('');
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setName(item.name);
    setPhone(item.phone || '');
    setCycleDays(item.cycleDays || 30);
    setDebt(item.debt ? String(item.debt) : '');
    setNotes(item.notes || '');
  };

  const handleRenewCycle = (item) => {
    const nowIso = new Date().toISOString();
    const newDue = addDaysToDate(nowIso, item.cycleDays || 30);
    setSubscribers((prev) =>
      prev.map((sub) =>
        sub.id === item.id
          ? {
              ...sub,
              startDate: nowIso,
              dueDate: newDue,
            }
          : sub
      )
    );
    Alert.alert('تم التجديد', `تم تجديد اشتراك ${item.name} لمدة ${item.cycleDays || 30} يوم`);
  };

  const handleClearDebt = (item) => {
    Alert.alert(
      'تصفية الدين',
      `هل تم استلام كامل الدين (${item.debt}) من ${item.name}؟`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'نعم، تصفية',
          onPress: () => {
            setSubscribers((prev) =>
              prev.map((sub) => (sub.id === item.id ? { ...sub, debt: 0 } : sub))
            );
          },
        },
      ]
    );
  };

  const handleDelete = (item) => {
    Alert.alert('حذف مشترك', `هل أنت متأكد من حذف ${item.name}؟`, [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: () => {
          setSubscribers((prev) => prev.filter((sub) => sub.id !== item.id));
        },
      },
    ]);
  };

  const handleSendWhatsApp = async (item) => {
    const waPhone = normalizePhoneForWhatsApp(item.phone);
    if (!waPhone) {
      Alert.alert('تنبيه', 'رقم هاتف المشترك غير متوفر أو غير صحيح');
      return;
    }

    const remDays = getRemainingDays(item.dueDate);
    const statusText =
      remDays < 0
        ? `متأخر منذ ${Math.abs(remDays)} يوم`
        : remDays === 0
        ? 'ينتهي اليوم'
        : `متبقي ${remDays} يوم`;

    const debtLine =
      item.debt && item.debt > 0
        ? `\nالرصيد / الدين المستحق: ${item.debt.toLocaleString()} د.ع`
        : '';

    const message =
      `السلام عليكم ${item.name}\n` +
      `تذكير من محطة سجاد آرو لتصفية المياه:\n` +
      `نظام الاشتراك: ${item.cycleDays || 30} يوم (${statusText})\n` +
      `تاريخ الاستحقاق: ${formatDateArabic(item.dueDate)}` +
      debtLine;

    const url = `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert('خطأ', 'تعذر فتح واتساب على هذا الجهاز');
    }
  };

  const filteredSubscribers = subscribers.filter((sub) => {
    const matchesSearch =
      sub.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (sub.phone || '').includes(searchQuery);

    if (!matchesSearch) return false;

    const rem = getRemainingDays(sub.dueDate);
    if (filterMode === 'due') return rem <= 3;
    if (filterMode === 'debt') return (sub.debt || 0) > 0;
    return true;
  });

  const totalDebt = subscribers.reduce((sum, s) => sum + (Number(s.debt) || 0), 0);
  const dueSoonCount = subscribers.filter((s) => getRemainingDays(s.dueDate) <= 3).length;

  const renderSubscriber = ({ item }) => {
    const remDays = getRemainingDays(item.dueDate);
    const isOverdue = remDays < 0;
    const isDueSoon = remDays >= 0 && remDays <= 3;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.subName}>{item.name}</Text>
            <Text style={styles.subMeta}>
              الهاتف: {item.phone || '—'} • دورة: {item.cycleDays || 30} يوم
            </Text>
          </View>
          <View
            style={[
              styles.badge,
              isOverdue
                ? styles.badgeDanger
                : isDueSoon
                ? styles.badgeWarn
                : styles.badgeOk,
            ]}
          >
            <Text style={styles.badgeText}>
              {isOverdue
                ? `متأخر ${Math.abs(remDays)} ي`
                : remDays === 0
                ? 'اليوم'
                : `${remDays} ي متبقي`}
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoText}>الاستحقاق: {formatDateArabic(item.dueDate)}</Text>
          <Text style={[styles.debtText, (item.debt || 0) > 0 && styles.debtActive]}>
            الدين: {(Number(item.debt) || 0).toLocaleString()} د.ع
          </Text>
        </View>

        {item.notes ? <Text style={styles.notesText}>ملاحظة: {item.notes}</Text> : null}

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.renewBtn]}
            onPress={() => handleRenewCycle(item)}
          >
            <Text style={styles.actionBtnText}>تجديد الدورة</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.waBtn]}
            onPress={() => handleSendWhatsApp(item)}
          >
            <Text style={styles.actionBtnText}>واتساب</Text>
          </TouchableOpacity>

          {(item.debt || 0) > 0 && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.debtBtn]}
              onPress={() => handleClearDebt(item)}
            >
              <Text style={styles.actionBtnText}>تصفية دين</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.actionBtn, styles.editBtn]}
            onPress={() => handleEdit(item)}
          >
            <Text style={styles.actionBtnText}>تعديل</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.delBtn]}
            onPress={() => handleDelete(item)}
          >
            <Text style={styles.actionBtnText}>حذف</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0b5ed7" />
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.headerTitle}>محطة سجاد آرو</Text>
          <Text style={styles.headerSub}>إدارة المشتركين، دورات 15/30 يوم، والديون</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{subscribers.length}</Text>
            <Text style={styles.statLabel}>المشتركون</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#d97706' }]}>{dueSoonCount}</Text>
            <Text style={styles.statLabel}>قريب / متأخر</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#dc2626' }]}>
              {totalDebt.toLocaleString()}
            </Text>
            <Text style={styles.statLabel}>إجمالي الديون</Text>
          </View>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>
            {editingId ? 'تعديل بيانات مشترك' : 'إضافة مشترك جديد'}
          </Text>

          <TextInput
            style={styles.input}
            placeholder="اسم المشترك / صاحب الخزان"
            placeholderTextColor="#64748b"
            value={name}
            onChangeText={setName}
            textAlign="right"
          />

          <TextInput
            style={styles.input}
            placeholder="رقم الهاتف (مثال: 077xxxxxxxx)"
            placeholderTextColor="#64748b"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            textAlign="right"
          />

          <Text style={styles.fieldLabel}>مدة الدورة:</Text>
          <View style={styles.cycleRow}>
            <TouchableOpacity
              style={[styles.cycleBtn, cycleDays === 15 && styles.cycleBtnActive]}
              onPress={() => setCycleDays(15)}
            >
              <Text
                style={[styles.cycleBtnText, cycleDays === 15 && styles.cycleBtnTextActive]}
              >
                15 يوم
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.cycleBtn, cycleDays === 30 && styles.cycleBtnActive]}
              onPress={() => setCycleDays(30)}
            >
              <Text
                style={[styles.cycleBtnText, cycleDays === 30 && styles.cycleBtnTextActive]}
              >
                30 يوم
              </Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.input}
            placeholder="مبلغ الدين المستحق (اختياري)"
            placeholderTextColor="#64748b"
            value={debt}
            onChangeText={setDebt}
            keyboardType="numeric"
            textAlign="right"
          />

          <TextInput
            style={styles.input}
            placeholder="ملاحظات (العنوان أو سعة الخزان...)"
            placeholderTextColor="#64748b"
            value={notes}
            onChangeText={setNotes}
            textAlign="right"
          />

          <View style={styles.formBtnsRow}>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveSubscriber}>
              <Text style={styles.primaryBtnText}>
                {editingId ? 'حفظ التعديلات' : 'إضافة المشترك'}
              </Text>
            </TouchableOpacity>

            {editingId && (
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setEditingId(null);
                  setName('');
                  setPhone('');
                  setCycleDays(30);
                  setDebt('');
                  setNotes('');
                }}
              >
                <Text style={styles.cancelBtnText}>إلغاء</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.filterSection}>
          <TextInput
            style={styles.searchInput}
            placeholder="بحث بالاسم أو رقم الهاتف..."
            placeholderTextColor="#64748b"
            value={searchQuery}
            onChangeText={setSearchQuery}
            textAlign="right"
          />

          <View style={styles.tabsRow}>
            <TouchableOpacity
              style={[styles.tabBtn, filterMode === 'all' && styles.tabActive]}
              onPress={() => setFilterMode('all')}
            >
              <Text style={[styles.tabText, filterMode === 'all' && styles.tabTextActive]}>
                الكل ({subscribers.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, filterMode === 'due' && styles.tabActive]}
              onPress={() => setFilterMode('due')}
            >
              <Text style={[styles.tabText, filterMode === 'due' && styles.tabTextActive]}>
                مستحق / متأخر ({dueSoonCount})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, filterMode === 'debt' && styles.tabActive]}
              onPress={() => setFilterMode('debt')}
            >
              <Text style={[styles.tabText, filterMode === 'debt' && styles.tabTextActive]}>
                عليهم ديون
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {filteredSubscribers.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>لا توجد سجلات مطابقة حالياً</Text>
          </View>
        ) : (
          <FlatList
            data={filteredSubscribers}
            keyExtractor={(item) => item.id}
            renderItem={renderSubscriber}
            scrollEnabled={false}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  scrollContent: { padding: 14, paddingBottom: 40 },
  header: {
    backgroundColor: '#0b5ed7',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  headerSub: {
    color: '#dbeafe',
    fontSize: 13,
    marginTop: 4,
    textAlign: 'right',
  },
  statsRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    elevation: 1,
  },
  statNum: { fontSize: 18, fontWeight: 'bold', color: '#0f172a' },
  statLabel: { fontSize: 12, color: '#64748b', marginTop: 2 },
  formCard: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 10,
    textAlign: 'right',
  },
  fieldLabel: {
    fontSize: 13,
    color: '#334155',
    marginBottom: 6,
    textAlign: 'right',
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    marginBottom: 10,
  },
  cycleRow: {
    flexDirection: 'row-reverse',
    gap: 10,
    marginBottom: 10,
  },
  cycleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0b5ed7',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  cycleBtnActive: { backgroundColor: '#0b5ed7' },
  cycleBtnText: { color: '#0b5ed7', fontWeight: 'bold' },
  cycleBtnTextActive: { color: '#ffffff' },
  formBtnsRow: { flexDirection: 'row-reverse', gap: 8, marginTop: 4 },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#16a34a',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#ffffff', fontWeight: 'bold', fontSize: 15 },
  cancelBtn: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 8,
  },
  cancelBtnText: { color: '#334155', fontWeight: 'bold' },
  filterSection: { marginBottom: 10 },
  searchInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    marginBottom: 8,
  },
  tabsRow: { flexDirection: 'row-reverse', gap: 6 },
  tabBtn: {
    flex: 1,
    backgroundColor: '#e2e8f0',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: '#0f172a' },
  tabText: { fontSize: 12, color: '#334155', fontWeight: '600' },
  tabTextActive: { color: '#ffffff' },
  card: {
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  subName: { fontSize: 16, fontWeight: 'bold', color: '#0f172a', textAlign: 'right' },
  subMeta: { fontSize: 12, color: '#64748b', marginTop: 2, textAlign: 'right' },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeOk: { backgroundColor: '#dcfce7' },
  badgeWarn: { backgroundColor: '#fef3c7' },
  badgeDanger: { backgroundColor: '#fee2e2' },
  badgeText: { fontSize: 11, fontWeight: 'bold', color: '#0f172a' },
  infoRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  infoText: { fontSize: 13, color: '#334155' },
  debtText: { fontSize: 13, color: '#64748b', fontWeight: '600' },
  debtActive: { color: '#dc2626', fontWeight: 'bold' },
  notesText: { fontSize: 12, color: '#475569', marginTop: 6, textAlign: 'right' },
  actionsRow: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  actionBtn: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 7 },
  actionBtnText: { color: '#ffffff', fontSize: 12, fontWeight: 'bold' },
  renewBtn: { backgroundColor: '#0284c7' },
  waBtn: { backgroundColor: '#16a34a' },
  debtBtn: { backgroundColor: '#d97706' },
  editBtn: { backgroundColor: '#475569' },
  delBtn: { backgroundColor: '#dc2626' },
  emptyBox: {
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: { color: '#64748b', fontSize: 14 },
});
