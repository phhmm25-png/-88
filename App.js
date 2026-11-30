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

const AUTH_EMAIL_KEY = '@sajjad_ro_auth_email_v1';
const LANG_STORAGE_KEY = '@sajjad_ro_app_lang_v1';

const getSubscribersKey = (email) =>
  `@sajjad_ro_subscribers_${email.trim().toLowerCase()}_v1`;

// تحويل أي أرقام عربية/هندية إلى أرقام إنجليزية 0-9 دائماً
const toEnglishDigits = (value) => {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776));
};

const formatEnglishNumber = (num) => {
  const cleanNum = Number(toEnglishDigits(num));
  if (Number.isNaN(cleanNum)) return '0';
  return toEnglishDigits(cleanNum.toLocaleString('en-US'));
};

const formatEnglishDate = (isoString) => {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = String(d.getFullYear());
  return toEnglishDigits(`${day}/${month}/${year}`);
};

const STRINGS = {
  ar: {
    gateTitle: 'تسجيل الدخول إلى سجاد آرو',
    gateSub: 'سجّل إيميلك أولاً لبدء صفحة نظيفة ومزامنة المشتركين الخاصة بحسابك.',
    emailLabel: 'البريد الإلكتروني',
    emailPlaceholder: 'name@example.com',
    enterBtn: 'دخول وبدء المزامنة',
    invalidEmail: 'يرجى إدخال بريد إلكتروني صحيح',
    appTitle: 'محطة سجاد آرو',
    appSub: 'إدارة المشتركين، دورات 15/30 يوم، والديون',
    accountLabel: 'الحساب النشط:',
    settingsTitle: 'إعدادات التطبيق',
    languageLabel: 'لغة التطبيق',
    languageHint: 'التبديل بين العربية والإنجليزية (الأرقام تبقى إنجليزية 0-9)',
    arabic: 'العربية',
    english: 'English',
    switchAccount: 'تغيير الإيميل / خروج',
    subscribersStat: 'المشتركون',
    dueStat: 'قريب / متأخر',
    debtStat: 'إجمالي الديون',
    addTitle: 'إضافة مشترك جديد',
    editTitle: 'تعديل بيانات مشترك',
    namePh: 'اسم المشترك / صاحب الخزان',
    phonePh: 'رقم الهاتف (مثال: 077xxxxxxxx)',
    cycleLabel: 'مدة الدورة:',
    days15: '15 يوم',
    days30: '30 يوم',
    debtPh: 'مبلغ الدين المستحق (اختياري)',
    notesPh: 'ملاحظات (العنوان أو سعة الخزان...)',
    saveNew: 'إضافة المشترك',
    saveEdit: 'حفظ التعديلات',
    cancel: 'إلغاء',
    searchPh: 'بحث بالاسم أو رقم الهاتف...',
    allTab: 'الكل',
    dueTab: 'مستحق / متأخر',
    debtTab: 'عليهم ديون',
    emptyList: 'لا توجد سجلات مطابقة حالياً',
    phoneLabel: 'الهاتف',
    cycleCard: 'دورة',
    dayUnit: 'يوم',
    dayShort: 'ي',
    overdueShort: 'متأخر',
    todayLabel: 'اليوم',
    remLeft: 'متبقي',
    dueDateLabel: 'الاستحقاق',
    debtLabel: 'الدين',
    currency: 'د.ع',
    noteLabel: 'ملاحظة',
    renewBtn: 'تجديد الدورة',
    waBtn: 'واتساب',
    clearDebtBtn: 'تصفية دين',
    editBtn: 'تعديل',
    deleteBtn: 'حذف',
    alertNameReq: 'يرجى إدخال اسم المشترك',
    alertWarn: 'تنبيه',
    alertError: 'خطأ',
    loadErr: 'تعذر تحميل بيانات المشتركين',
    saveErr: 'تعذر حفظ التغييرات محلياً',
    renewDoneTitle: 'تم التجديد',
    renewDoneMsg: (name, days) =>
      `تم تجديد اشتراك ${name} لمدة ${toEnglishDigits(days)} يوم`,
    clearDebtTitle: 'تصفية الدين',
    clearDebtMsg: (debt, name) =>
      `هل تم استلام كامل الدين (${formatEnglishNumber(debt)}) من ${name}؟`,
    confirmYes: 'نعم، تصفية',
    deleteTitle: 'حذف مشترك',
    deleteMsg: (name) => `هل أنت متأكد من حذف ${name}؟`,
    deleteConfirm: 'حذف',
    badPhone: 'رقم هاتف المشترك غير متوفر أو غير صحيح',
    waFail: 'تعذر فتح واتساب على هذا الجهاز',
    waOverdue: (d) => `متأخر منذ ${toEnglishDigits(d)} يوم`,
    waToday: 'ينتهي اليوم',
    waRem: (d) => `متبقي ${toEnglishDigits(d)} يوم`,
    waDebtLine: (debt) =>
      `\nالرصيد / الدين المستحق: ${formatEnglishNumber(debt)} د.ع`,
    waBody: (item, statusText, debtLine) =>
      `السلام عليكم ${item.name}\n` +
      `تذكير من محطة سجاد آرو لتصفية المياه:\n` +
      `نظام الاشتراك: ${toEnglishDigits(item.cycleDays || 30)} يوم (${statusText})\n` +
      `تاريخ الاستحقاق: ${formatEnglishDate(item.dueDate)}` +
      debtLine,
  },
  en: {
    gateTitle: 'Sign in to Subora',
    gateSub: 'Enter your email first to start clean and sync subscribers for your account.',
    emailLabel: 'Email Address',
    emailPlaceholder: 'name@example.com',
    enterBtn: 'Continue & Sync',
    invalidEmail: 'Please enter a valid email address',
    appTitle: 'Sajjad RO Station',
    appSub: 'Subscribers, 15/30-day cycles, and balances',
    accountLabel: 'Active Account:',
    settingsTitle: 'App Settings',
    languageLabel: 'App Language',
    languageHint: 'Switch between Arabic and English (numbers stay 0-9)',
    arabic: 'العربية',
    english: 'English',
    switchAccount: 'Switch Email / Sign Out',
    subscribersStat: 'Subscribers',
    dueStat: 'Due / Overdue',
    debtStat: 'Total Debt',
    addTitle: 'Add New Subscriber',
    editTitle: 'Edit Subscriber',
    namePh: 'Subscriber / Tank Owner Name',
    phonePh: 'Phone number (e.g. 077xxxxxxxx)',
    cycleLabel: 'Cycle Duration:',
    days15: '15 Days',
    days30: '30 Days',
    debtPh: 'Outstanding debt amount (optional)',
    notesPh: 'Notes (address or tank capacity...)',
    saveNew: 'Add Subscriber',
    saveEdit: 'Save Changes',
    cancel: 'Cancel',
    searchPh: 'Search by name or phone...',
    allTab: 'All',
    dueTab: 'Due / Overdue',
    debtTab: 'With Debt',
    emptyList: 'No matching records right now',
    phoneLabel: 'Phone',
    cycleCard: 'Cycle',
    dayUnit: 'days',
    dayShort: 'd',
    overdueShort: 'Overdue',
    todayLabel: 'Today',
    remLeft: 'left',
    dueDateLabel: 'Due Date',
    debtLabel: 'Debt',
    currency: 'IQD',
    noteLabel: 'Note',
    renewBtn: 'Renew',
    waBtn: 'WhatsApp',
    clearDebtBtn: 'Settle Debt',
    editBtn: 'Edit',
    deleteBtn: 'Delete',
    alertNameReq: 'Please enter subscriber name',
    alertWarn: 'Notice',
    alertError: 'Error',
    loadErr: 'Failed to load subscribers',
    saveErr: 'Failed to save changes locally',
    renewDoneTitle: 'Renewed',
    renewDoneMsg: (name, days) =>
      `Renewed ${name} for ${toEnglishDigits(days)} days`,
    clearDebtTitle: 'Settle Debt',
    clearDebtMsg: (debt, name) =>
      `Received full debt (${formatEnglishNumber(debt)}) from ${name}?`,
    confirmYes: 'Yes, Settle',
    deleteTitle: 'Delete Subscriber',
    deleteMsg: (name) => `Delete ${name}?`,
    deleteConfirm: 'Delete',
    badPhone: 'Subscriber phone number is missing or invalid',
    waFail: 'Unable to open WhatsApp on this device',
    waOverdue: (d) => `overdue by ${toEnglishDigits(d)} days`,
    waToday: 'due today',
    waRem: (d) => `${toEnglishDigits(d)} days remaining`,
    waDebtLine: (debt) =>
      `\nOutstanding Balance: ${formatEnglishNumber(debt)} IQD`,
    waBody: (item, statusText, debtLine) =>
      `Hello ${item.name},\n` +
      `Reminder from Sajjad RO Water Station:\n` +
      `Subscription cycle: ${toEnglishDigits(item.cycleDays || 30)} days (${statusText})\n` +
      `Due date: ${formatEnglishDate(item.dueDate)}` +
      debtLine,
  },
};

export default function App() {
  const [bootDone, setBootDone] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [emailError, setEmailError] = useState('');

  const [lang, setLang] = useState('ar');
  const [showSettings, setShowSettings] = useState(false);

  const [subscribers, setSubscribers] = useState([]);
  const [subscribersLoaded, setSubscribersLoaded] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [cycleDays, setCycleDays] = useState(30);
  const [debt, setDebt] = useState('');
  const [notes, setNotes] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'due' | 'debt'
  const [editingId, setEditingId] = useState(null);

  const t = STRINGS[lang] || STRINGS.ar;
  const isRtl = lang === 'ar';

  useEffect(() => {
    const initApp = async () => {
      try {
        const [savedEmail, savedLang] = await Promise.all([
          AsyncStorage.getItem(AUTH_EMAIL_KEY),
          AsyncStorage.getItem(LANG_STORAGE_KEY),
        ]);
        if (savedLang === 'en' || savedLang === 'ar') {
          setLang(savedLang);
        }
        if (savedEmail) {
          setUserEmail(savedEmail);
        }
      } catch {
        // تجاهل خطأ التهيئة الأولية
      } finally {
        setBootDone(true);
      }
    };
    initApp();
  }, []);

  useEffect(() => {
    if (!userEmail) {
      setSubscribers([]);
      setSubscribersLoaded(false);
      return;
    }

    let active = true;
    const loadForEmail = async () => {
      setSubscribersLoaded(false);
      try {
        const key = getSubscribersKey(userEmail);
        const jsonValue = await AsyncStorage.getItem(key);
        if (!active) return;
        if (jsonValue != null) {
          const parsed = JSON.parse(jsonValue);
          setSubscribers(Array.isArray(parsed) ? parsed : []);
        } else {
          // بداية نظيفة فارغة لأول دخول بهذا الإيميل
          setSubscribers([]);
          await AsyncStorage.setItem(key, JSON.stringify([]));
        }
      } catch {
        if (active) {
          Alert.alert(t.alertError, t.loadErr);
        }
      } finally {
        if (active) {
          setSubscribersLoaded(true);
        }
      }
    };

    loadForEmail();
    return () => {
      active = false;
    };
  }, [userEmail]);

  useEffect(() => {
    if (!userEmail || !subscribersLoaded) return;
    const saveForEmail = async () => {
      try {
        await AsyncStorage.setItem(
          getSubscribersKey(userEmail),
          JSON.stringify(subscribers)
        );
      } catch {
        Alert.alert(t.alertError, t.saveErr);
      }
    };
    saveForEmail();
  }, [subscribers, userEmail, subscribersLoaded]);

  const handleChangeLang = async (nextLang) => {
    setLang(nextLang);
    try {
      await AsyncStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // تجاهل خطأ الحفظ
    }
  };

  const handleEmailSubmit = async () => {
    const clean = toEnglishDigits(emailInput).trim().toLowerCase();
    if (!clean || !clean.includes('@') || !clean.includes('.')) {
      setEmailError(t.invalidEmail);
      return;
    }
    setEmailError('');
    try {
      await AsyncStorage.setItem(AUTH_EMAIL_KEY, clean);
    } catch {
      // تجاهل خطأ الحفظ
    }
    setUserEmail(clean);
    setEmailInput('');
  };

  const handleSignOut = async () => {
    try {
      await AsyncStorage.removeItem(AUTH_EMAIL_KEY);
    } catch {
      // تجاهل خطأ الحذف
    }
    setUserEmail('');
    setShowSettings(false);
    setEditingId(null);
  };

  const addDaysToDate = (baseDateStr, days) => {
    const base = baseDateStr ? new Date(baseDateStr) : new Date();
    const cleanDays = Number(toEnglishDigits(days)) || 30;
    const result = new Date(base.getTime() + cleanDays * 24 * 60 * 60 * 1000);
    return result.toISOString();
  };

  const getRemainingDays = (dueDateIso) => {
    if (!dueDateIso) return 0;
    const now = new Date();
    const due = new Date(dueDateIso);
    const diffMs = due.setHours(0, 0, 0, 0) - now.setHours(0, 0, 0, 0);
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  };

  const normalizePhoneForWhatsApp = (rawPhone) => {
    let cleaned = toEnglishDigits(rawPhone || '').replace(/[^\d]/g, '');
    if (cleaned.startsWith('07')) {
      cleaned = '964' + cleaned.slice(1);
    } else if (cleaned.startsWith('7') && cleaned.length === 10) {
      cleaned = '964' + cleaned;
    }
    return cleaned;
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setPhone('');
    setCycleDays(30);
    setDebt('');
    setNotes('');
  };

  const handleSaveSubscriber = () => {
    if (!name.trim()) {
      Alert.alert(t.alertWarn, t.alertNameReq);
      return;
    }

    const parsedDebt = parseFloat(toEnglishDigits(debt)) || 0;
    const cleanPhone = toEnglishDigits(phone).trim();
    const nowIso = new Date().toISOString();

    if (editingId) {
      setSubscribers((prev) =>
        prev.map((item) => {
          if (item.id !== editingId) return item;
          const cycleChanged = item.cycleDays !== cycleDays;
          const nextDue = cycleChanged
            ? addDaysToDate(nowIso, cycleDays)
            : item.dueDate;
          return {
            ...item,
            name: name.trim(),
            phone: cleanPhone,
            cycleDays,
            dueDate: nextDue,
            debt: parsedDebt,
            notes: notes.trim(),
          };
        })
      );
      resetForm();
    } else {
      const newSub = {
        id: toEnglishDigits(Date.now()),
        name: name.trim(),
        phone: cleanPhone,
        cycleDays,
        startDate: nowIso,
        dueDate: addDaysToDate(nowIso, cycleDays),
        debt: parsedDebt,
        notes: notes.trim(),
      };
      setSubscribers((prev) => [newSub, ...prev]);
      resetForm();
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setName(item.name);
    setPhone(toEnglishDigits(item.phone || ''));
    setCycleDays(item.cycleDays || 30);
    setDebt(item.debt ? toEnglishDigits(item.debt) : '');
    setNotes(item.notes || '');
  };

  const handleRenewCycle = (item) => {
    const nowIso = new Date().toISOString();
    const days = item.cycleDays || 30;
    const newDue = addDaysToDate(nowIso, days);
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
    Alert.alert(t.renewDoneTitle, t.renewDoneMsg(item.name, days));
  };

  const handleClearDebt = (item) => {
    Alert.alert(t.clearDebtTitle, t.clearDebtMsg(item.debt, item.name), [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.confirmYes,
        onPress: () => {
          setSubscribers((prev) =>
            prev.map((sub) => (sub.id === item.id ? { ...sub, debt: 0 } : sub))
          );
        },
      },
    ]);
  };

  const handleDelete = (item) => {
    Alert.alert(t.deleteTitle, t.deleteMsg(item.name), [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.deleteConfirm,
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
      Alert.alert(t.alertWarn, t.badPhone);
      return;
    }

    const remDays = getRemainingDays(item.dueDate);
    const statusText =
      remDays < 0
        ? t.waOverdue(Math.abs(remDays))
        : remDays === 0
        ? t.waToday
        : t.waRem(remDays);

    const debtLine =
      item.debt && item.debt > 0 ? t.waDebtLine(item.debt) : '';

    const message = t.waBody(item, statusText, debtLine);
    const url = `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert(t.alertError, t.waFail);
    }
  };

  if (!bootDone) {
    return <SafeAreaView style={styles.container} />;
  }

  // بوابة الدخول بالإيميل قبل فتح أي بيانات
  if (!userEmail) {
    return (
      <SafeAreaView style={styles.gateContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#0b5ed7" />
        <View style={styles.gateCard}>
          <Text style={[styles.gateTitle, { textAlign: isRtl ? 'right' : 'left' }]}>
            {t.gateTitle}
          </Text>
          <Text style={[styles.gateSub, { textAlign: isRtl ? 'right' : 'left' }]}>
            {t.gateSub}
          </Text>

          <Text style={[styles.fieldLabel, { textAlign: isRtl ? 'right' : 'left' }]}>
            {t.emailLabel}
          </Text>
          <TextInput
            style={[styles.input, { textAlign: 'left' }]}
            placeholder={t.emailPlaceholder}
            placeholderTextColor="#64748b"
            value={emailInput}
            onChangeText={(txt) => {
              setEmailInput(txt);
              if (emailError) setEmailError('');
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          {emailError ? (
            <Text style={[styles.errorText, { textAlign: isRtl ? 'right' : 'left' }]}>
              {emailError}
            </Text>
          ) : null}

          <TouchableOpacity style={styles.primaryBtn} onPress={handleEmailSubmit}>
            <Text style={styles.primaryBtnText}>{t.enterBtn}</Text>
          </TouchableOpacity>

          <View style={styles.gateLangRow}>
            <TouchableOpacity
              style={[styles.langChip, lang === 'ar' && styles.langChipActive]}
              onPress={() => handleChangeLang('ar')}
            >
              <Text style={[styles.langChipText, lang === 'ar' && styles.langChipTextActive]}>
                {t.arabic}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.langChip, lang === 'en' && styles.langChipActive]}
              onPress={() => handleChangeLang('en')}
            >
              <Text style={[styles.langChipText, lang === 'en' && styles.langChipTextActive]}>
                {t.english}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const cleanSearch = toEnglishDigits(searchQuery).toLowerCase();

  const filteredSubscribers = subscribers.filter((sub) => {
    const cleanSubPhone = toEnglishDigits(sub.phone || '');
    const matchesSearch =
      sub.name.toLowerCase().includes(cleanSearch) ||
      cleanSubPhone.includes(cleanSearch);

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
    const alignStyle = { textAlign: isRtl ? 'right' : 'left' };
    const rowDir = { flexDirection: isRtl ? 'row-reverse' : 'row' };

    return (
      <View style={styles.card}>
        <View style={[styles.cardHeader, rowDir]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.subName, alignStyle]}>{item.name}</Text>
            <Text style={[styles.subMeta, alignStyle]}>
              {t.phoneLabel}: {toEnglishDigits(item.phone) || '—'} • {t.cycleCard}:{' '}
              {toEnglishDigits(item.cycleDays || 30)} {t.dayUnit}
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
                ? `${t.overdueShort} ${toEnglishDigits(Math.abs(remDays))}${t.dayShort}`
                : remDays === 0
                ? t.todayLabel
                : `${toEnglishDigits(remDays)}${t.dayShort} ${t.remLeft}`}
            </Text>
          </View>
        </View>

        <View style={[styles.infoRow, rowDir]}>
          <Text style={styles.infoText}>
            {t.dueDateLabel}: {formatEnglishDate(item.dueDate)}
          </Text>
          <Text style={[styles.debtText, (item.debt || 0) > 0 && styles.debtActive]}>
            {t.debtLabel}: {formatEnglishNumber(item.debt || 0)} {t.currency}
          </Text>
        </View>

        {item.notes ? (
          <Text style={[styles.notesText, alignStyle]}>
            {t.noteLabel}: {item.notes}
          </Text>
        ) : null}

        <View style={[styles.actionsRow, rowDir]}>
          <TouchableOpacity
