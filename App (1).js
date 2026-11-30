import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LANG_STORAGE_KEY = '@sajjad_ro_lang_v1';
const ACCOUNT_STORAGE_KEY = '@sajjad_ro_account_v1';
const SUBSCRIBERS_PREFIX = '@sajjad_ro_subscribers_';
const SUBSCRIBERS_SUFFIX = '_v1';

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

function toEnglishDigits(value) {
  if (value === null || value === undefined) return '';
  let out = String(value);
  for (let i = 0; i < 10; i += 1) {
    out = out.replace(new RegExp(ARABIC_DIGITS[i], 'g'), String(i));
    out = out.replace(new RegExp(PERSIAN_DIGITS[i], 'g'), String(i));
  }
  return out;
}

function formatIsoDateEnglish(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseIsoDateLocal(isoString) {
  if (!isoString || typeof isoString !== 'string') return null;
  const clean = toEnglishDigits(isoString).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(year, month - 1, day);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return null;
  }
  return dt;
}

function addDaysToDateString(isoDateStr, daysToAdd) {
  const base = parseIsoDateLocal(isoDateStr) || new Date();
  const next = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + Number(daysToAdd || 0)
  );
  return formatIsoDateEnglish(next);
}

function getDaysRemaining(dueDateStr) {
  const target = parseIsoDateLocal(dueDateStr);
  if (!target) return 0;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueStart = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  );
  const diffMs = dueStart.getTime() - todayStart.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

function normalizePhoneForWhatsApp(rawPhone) {
  const digitsOnly = toEnglishDigits(rawPhone || '').replace(/[^\d]/g, '');
  if (!digitsOnly) return '';
  if (digitsOnly.startsWith('00')) {
    return digitsOnly.slice(2);
  }
  if (digitsOnly.startsWith('07') && digitsOnly.length === 11) {
    return `964${digitsOnly.slice(1)}`;
  }
  return digitsOnly;
}

function getSubscriberStorageKey(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  return `${SUBSCRIBERS_PREFIX}${cleanEmail}${SUBSCRIBERS_SUFFIX}`;
}

const TRANSLATIONS = {
  ar: {
    appName: 'محطة سجاد أر أو',
    loginTitle: 'تسجيل الدخول إلى المحطة',
    loginSubtitle: 'أدخل بريدك الإلكتروني واسم المحطة لحفظ المشتركين والديون تلقائياً.',
    emailLabel: 'البريد الإلكتروني',
    emailPlaceholder: 'example@gmail.com',
    stationNameLabel: 'اسم المحطة',
    stationNamePlaceholder: 'محطة سجاد أر أو',
    enterBtn: 'دخول وحفظ الحساب',
    invalidEmail: 'يرجى إدخال بريد إلكتروني صحيح يحتوي على @.',
    switchAccount: 'تبديل الحساب',
    totalSubs: 'المشتركون',
    dueSoon: 'قريب الاستحقاق',
    overdue: 'متأخرون',
    searchPlaceholder: 'ابحث بالاسم أو رقم الهاتف...',
    addSubscriber: '+ إضافة مشترك',
    filterAll: 'الكل',
    filterDue: 'مستحق / قريب',
    filterDebt: 'عليه دين',
    emptyTitle: 'لا يوجد مشتركين حالياً',
    emptyDesc: 'اضغط على "+ إضافة مشترك" لإضافة أول مشترك في القائمة.',
    cycleLabel: 'الدورة',
    daysUnit: 'يوم',
    dueDateLabel: 'الاستحقاق',
    daysLeftPrefix: 'متبقي',
    daysOverduePrefix: 'متأخر منذ',
    todayDue: 'مستحق اليوم',
    debtLabel: 'الدين',
    iqdUnit: 'دينار',
    notesLabel: 'ملاحظات',
    renewBtn: 'تجديد الاشتراك',
    whatsappBtn: 'واتساب',
    editBtn: 'تعديل',
    deleteBtn: 'حذف',
    editSubscriberTitle: 'تعديل بيانات المشترك',
    addSubscriberTitle: 'إضافة مشترك جديد',
    nameLabel: 'اسم المشترك *',
    namePlaceholder: 'مثال: أحمد علي',
    phoneLabel: 'رقم الهاتف / واتساب',
    phonePlaceholder: '07700000000',
    cycleDaysLabel: 'مدة الدورة (بالأيام)',
    debtAmountLabel: 'مبلغ الدين الحالي (دينار)',
    dueDateInputLabel: 'تاريخ الاستحقاق القادم (YYYY-MM-DD)',
    notesInputLabel: 'ملاحظات إضافية',
    notesPlaceholder: 'مثال: خزان سطحي، يفضل الصباح...',
    saveBtn: 'حفظ',
    cancelBtn: 'إلغاء',
    missingNameTitle: 'تنبيه',
    missingNameMsg: 'يرجى كتابة اسم المشترك أولاً.',
    renewTitle: 'تجديد اشتراك المشترك',
    renewSubtitlePrefix: 'سيتم تمديد الاشتراك لمدة',
    renewDebtLabel: 'تحديث مبلغ الدين (دينار)',
    confirmRenewBtn: 'تأكيد التجديد',
    deleteTitle: 'تأكيد الحذف',
    deleteMsgPrefix: 'هل أنت متأكد من حذف المشترك',
    noPhoneTitle: 'تنبيه',
    noPhoneMsg: 'لا يوجد رقم هاتف صالح لهذا المشترك.',
    whatsappCannotOpen: 'تعذر فتح تطبيق واتساب على هذا الجهاز.',
    waGreeting: 'مرحباً',
    waFromStation: 'من',
    waSubscriptionReminder: 'تذكير بموعد اشتراك الماء: تاريخ الاستحقاق',
    waDebtReminder: 'مبلغ الدين المسجل حالياً:',
    waThanks: 'شكراً لتعاملكم معنا.',
  },
  en: {
    appName: 'Sajjad RO Station',
    loginTitle: 'Station Account Sign In',
    loginSubtitle: 'Enter your email and station name to persist subscribers and balances locally.',
    emailLabel: 'Email Address',
    emailPlaceholder: 'example@gmail.com',
    stationNameLabel: 'Station Name',
    stationNamePlaceholder: 'Sajjad RO Station',
    enterBtn: 'Continue & Save Account',
    invalidEmail: 'Please enter a valid email address containing @.',
    switchAccount: 'Switch Account',
    totalSubs: 'Subscribers',
    dueSoon: 'Due Soon',
    overdue: 'Overdue',
    searchPlaceholder: 'Search by name or phone...',
    addSubscriber: '+ Add Subscriber',
    filterAll: 'All',
    filterDue: 'Due / Soon',
    filterDebt: 'Has Debt',
    emptyTitle: 'No subscribers yet',
    emptyDesc: 'Tap "+ Add Subscriber" to create your first subscriber.',
    cycleLabel: 'Cycle',
    daysUnit: 'days',
    dueDateLabel: 'Due',
    daysLeftPrefix: 'In',
    daysOverduePrefix: 'Overdue by',
    todayDue: 'Due today',
    debtLabel: 'Debt',
    iqdUnit: 'IQD',
    notesLabel: 'Notes',
    renewBtn: 'Renew Cycle',
    whatsappBtn: 'WhatsApp',
    editBtn: 'Edit',
    deleteBtn: 'Delete',
    editSubscriberTitle: 'Edit Subscriber',
    addSubscriberTitle: 'Add Subscriber',
    nameLabel: 'Subscriber Name *',
    namePlaceholder: 'e.g. Ahmed Ali',
    phoneLabel: 'Phone / WhatsApp',
    phonePlaceholder: '07700000000',
    cycleDaysLabel: 'Cycle Length (days)',
    debtAmountLabel: 'Current Debt (IQD)',
    dueDateInputLabel: 'Next Due Date (YYYY-MM-DD)',
    notesInputLabel: 'Notes',
    notesPlaceholder: 'e.g. Roof tank, morning delivery...',
    saveBtn: 'Save',
    cancelBtn: 'Cancel',
    missingNameTitle: 'Notice',
    missingNameMsg: 'Please enter the subscriber name first.',
    renewTitle: 'Renew Subscription',
    renewSubtitlePrefix: 'Cycle will extend by',
    renewDebtLabel: 'Update Current Debt (IQD)',
    confirmRenewBtn: 'Confirm Renewal',
    deleteTitle: 'Confirm Delete',
    deleteMsgPrefix: 'Are you sure you want to delete',
    noPhoneTitle: 'Notice',
    noPhoneMsg: 'No valid phone number is saved for this subscriber.',
    whatsappCannotOpen: 'Unable to open WhatsApp on this device.',
    waGreeting: 'Hello',
    waFromStation: 'from',
    waSubscriptionReminder: 'Water subscription reminder: due date is',
    waDebtReminder: 'Current recorded balance:',
    waThanks: 'Thank you for your business.',
  },
};

export default function App() {
  const [lang, setLang] = useState('ar');
  const [account, setAccount] = useState(null);
  const [emailInput, setEmailInput] = useState('');
  const [stationNameInput, setStationNameInput] = useState('');

  const [subscribers, setSubscribers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all');

  const [editorVisible, setEditorVisible] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formCycleDays, setFormCycleDays] = useState('30');
  const [formDebt, setFormDebt] = useState('0');
  const [formDueDate, setFormDueDate] = useState(formatIsoDateEnglish(new Date()));
  const [formNotes, setFormNotes] = useState('');

  const [renewModalVisible, setRenewModalVisible] = useState(false);
  const [renewTarget, setRenewTarget] = useState(null);
  const [renewDebtInput, setRenewDebtInput] = useState('0');

  const t = TRANSLATIONS[lang] || TRANSLATIONS.ar;
  const isRtl = lang === 'ar';
  const alignStyle = { textAlign: isRtl ? 'right' : 'left' };
  const rowDir = { flexDirection: isRtl ? 'row-reverse' : 'row' };

  useEffect(() => {
    (async () => {
      try {
        const savedLang = await AsyncStorage.getItem(LANG_STORAGE_KEY);
        if (savedLang === 'ar' || savedLang === 'en') {
          setLang(savedLang);
        }
        const savedAccountRaw = await AsyncStorage.getItem(ACCOUNT_STORAGE_KEY);
        if (savedAccountRaw) {
          const parsedAccount = JSON.parse(savedAccountRaw);
          if (parsedAccount?.email) {
            setAccount(parsedAccount);
            setEmailInput(parsedAccount.email);
            setStationNameInput(parsedAccount.stationName || '');
            await loadSubscribersForEmail(parsedAccount.email);
          }
        }
      } catch (err) {
        console.log('Init error:', err);
      }
    })();
  }, []);

  const loadSubscribersForEmail = async (email) => {
    try {
      const key = getSubscriberStorageKey(email);
      const raw = await AsyncStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        setSubscribers(Array.isArray(parsed) ? parsed : []);
      } else {
        setSubscribers([]);
      }
    } catch (err) {
      console.log('Load subscribers error:', err);
      setSubscribers([]);
    }
  };

  const persistSubscribers = async (nextList, targetEmail = account?.email) => {
    setSubscribers(nextList);
    if (!targetEmail) return;
    try {
      const key = getSubscriberStorageKey(targetEmail);
      await AsyncStorage.setItem(key, JSON.stringify(nextList));
    } catch (err) {
      console.log('Save subscribers error:', err);
    }
  };

  const handleChangeLang = async (nextLang) => {
    setLang(nextLang);
    try {
      await AsyncStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch (err) {
      console.log('Lang save error:', err);
    }
  };

  const handleLogin = async () => {
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      Alert.alert(t.loginTitle, t.invalidEmail);
      return;
    }
    const cleanStation = stationNameInput.trim() || t.stationNamePlaceholder;
    const nextAccount = { email: cleanEmail, stationName: cleanStation };
    setAccount(nextAccount);
    try {
      await AsyncStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(nextAccount));
      await loadSubscribersForEmail(cleanEmail);
    } catch (err) {
      console.log('Login error:', err);
    }
  };

  const handleSwitchAccount = () => {
    setAccount(null);
    setSubscribers([]);
  };

  const openAddModal = () => {
    setEditingSub(null);
    setFormName('');
    setFormPhone('');
    setFormCycleDays('30');
    setFormDebt('0');
    setFormDueDate(addDaysToDateString(formatIsoDateEnglish(new Date()), 30));
    setFormNotes('');
    setEditorVisible(true);
  };

  const openEditModal = (sub) => {
    setEditingSub(sub);
    setFormName(sub.name || '');
    setFormPhone(toEnglishDigits(sub.phone || ''));
    setFormCycleDays(toEnglishDigits(sub.cycleDays || 30));
    setFormDebt(toEnglishDigits(sub.debt || 0));
    setFormDueDate(toEnglishDigits(sub.dueDate || formatIsoDateEnglish(new Date())));
    setFormNotes(sub.notes || '');
    setEditorVisible(true);
  };

  const handleSaveSubscriber = async () => {
    const trimmedName = formName.trim();
    if (!trimmedName) {
      Alert.alert(t.missingNameTitle, t.missingNameMsg);
      return;
    }

    const parsedCycle = Math.max(
      1,
      parseInt(toEnglishDigits(formCycleDays) || '30', 10) || 30
    );
    const parsedDebt = Math.max(
      0,
      parseInt(toEnglishDigits(formDebt) || '0', 10) || 0
    );
    const cleanDue =
      parseIsoDateLocal(formDueDate) ?
        formatIsoDateEnglish(parseIsoDateLocal(formDueDate)) :
        addDaysToDateString(formatIsoDateEnglish(new Date()), parsedCycle);

    if (editingSub) {
      const updated = subscribers.map((item) =>
        item.id === editingSub.id ?
          {
            ...item,
            name: trimmedName,
            phone: toEnglishDigits(formPhone).trim(),
            cycleDays: parsedCycle,
            debt: parsedDebt,
            dueDate: cleanDue,
            notes: formNotes.trim(),
          } :
          item
      );
      await persistSubscribers(updated);
    } else {
      const newSub = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: trimmedName,
        phone: toEnglishDigits(formPhone).trim(),
        cycleDays: parsedCycle,
        debt: parsedDebt,
        dueDate: cleanDue,
        notes: formNotes.trim(),
        createdAt: formatIsoDateEnglish(new Date()),
      };
      await persistSubscribers([newSub, ...subscribers]);
    }

    setEditorVisible(false);
  };

  const openRenewModal = (sub) => {
    setRenewTarget(sub);
    setRenewDebtInput(toEnglishDigits(sub.debt || 0));
    setRenewModalVisible(true);
  };

  const handleConfirmRenew = async () => {
    if (!renewTarget) return;
    const cycleDays = Math.max(
      1,
      parseInt(toEnglishDigits(renewTarget.cycleDays) || '30', 10) || 30
    );
    const nextDue = addDaysToDateString(
      formatIsoDateEnglish(new Date()),
      cycleDays
    );
    const nextDebt = Math.max(
      0,
      parseInt(toEnglishDigits(renewDebtInput) || '0', 10) || 0
    );

    const updated = subscribers.map((item) =>
      item.id === renewTarget.id ?
        {
          ...item,
          dueDate: nextDue,
          debt: nextDebt,
        } :
        item
    );

    await persistSubscribers(updated);
    setRenewModalVisible(false);
    setRenewTarget(null);
  };

  const handleDeleteSubscriber = (sub) => {
    Alert.alert(
      t.deleteTitle,
      `${t.deleteMsgPrefix} "${sub.name}"؟`,
      [
        { text: t.cancelBtn, style: 'cancel' },
        {
          text: t.deleteBtn,
          style: 'destructive',
          onPress: async () => {
            const filtered = subscribers.filter((item) => item.id !== sub.id);
            await persistSubscribers(filtered);
          },
        },
      ]
    );
  };

  const handleSendWhatsApp = async (sub) => {
    const waPhone = normalizePhoneForWhatsApp(sub.phone);
    if (!waPhone) {
      Alert.alert(t.noPhoneTitle, t.noPhoneMsg);
      return;
    }

    const stationLabel = account?.stationName || t.appName;
    const debtVal = Number(sub.debt || 0);
    const lines = [
      `${t.waGreeting} ${sub.name}،`,
      `${t.waSubscriptionReminder}: ${toEnglishDigits(sub.dueDate)} (${stationLabel}).`,
    ];
    if (debtVal > 0) {
      lines.push(
        `${t.waDebtReminder} ${toEnglishDigits(debtVal)} ${t.iqdUnit}.`
      );
    }
    lines.push(t.waThanks);

    const message = encodeURIComponent(lines.join('\n'));
    const url = `https://wa.me/${waPhone}?text=${message}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        await Linking.openURL(url);
      }
    } catch (err) {
      Alert.alert(t.noPhoneTitle, t.whatsappCannotOpen);
    }
  };

  const stats = React.useMemo(() => {
    let dueSoonCount = 0;
    let overdueCount = 0;
    for (const sub of subscribers) {
      const days = getDaysRemaining(sub.dueDate);
      if (days < 0) {
        overdueCount += 1;
      } else if (days <= 3) {
        dueSoonCount += 1;
      }
    }
    return {
      total: subscribers.length,
      dueSoon: dueSoonCount,
      overdue: overdueCount,
    };
  }, [subscribers]);

  const filteredSubscribers = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = toEnglishDigits(searchQuery).trim();

    return subscribers.filter((sub) => {
      const nameMatch = String(sub.name || '').toLowerCase().includes(q);
      const phoneClean = toEnglishDigits(sub.phone || '');
      const phoneMatch =
        (qDigits && phoneClean.includes(qDigits)) ||
        String(sub.phone || '').toLowerCase().includes(q);

      if ((q || qDigits) && !nameMatch && !phoneMatch) {
        return false;
      }

      const days = getDaysRemaining(sub.dueDate);
      const debtVal = Number(sub.debt || 0);

      if (filterMode === 'due') {
        return days <= 3;
      }
      if (filterMode === 'debt') {
        return debtVal > 0;
      }
      return true;
    });
  }, [subscribers, searchQuery, filterMode]);

  const renderLanguageSwitch = () => (
    <View style={[styles.langRow, rowDir]}>
      <TouchableOpacity
        style={[styles.langChip, lang === 'ar' && styles.langChipActive]}
        onPress={() => handleChangeLang('ar')}
      >
        <Text
          style={[
            styles.langChipText,
            lang === 'ar' && styles.langChipTextActive,
          ]}
        >
          العربية
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.langChip, lang === 'en' && styles.langChipActive]}
        onPress={() => handleChangeLang('en')}
      >
        <Text
          style={[
            styles.langChipText,
            lang === 'en' && styles.langChipTextActive,
          ]}
        >
          English
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderSubscriber = ({ item }) => {
    const daysLeft = getDaysRemaining(item.dueDate);
    const debtVal = Number(item.debt || 0);

    let statusText = `${t.daysLeftPrefix} ${toEnglishDigits(daysLeft)} ${t.daysUnit}`;
    let badgeStyle = styles.badgeOk;
    let dueTextStyle = styles.infoText;

    if (daysLeft < 0) {
      statusText = `${t.daysOverduePrefix} ${toEnglishDigits(Math.abs(daysLeft))} ${t.daysUnit}`;
      badgeStyle = styles.badgeDanger;
      dueTextStyle = styles.dangerText;
    } else if (daysLeft === 0) {
      statusText = t.todayDue;
      badgeStyle = styles.badgeWarn;
      dueTextStyle = styles.warnText;
    } else if (daysLeft <= 3) {
      badgeStyle = styles.badgeWarn;
      dueTextStyle = styles.warnText;
    }

    return (
      <View style={styles.card}>
        <View style={[styles.cardHeader, rowDir]}>
          <View style={styles.cardHeaderText}>
            <Text style={[styles.subName, alignStyle]}>{item.name}</Text>
            <Text style={[styles.subMeta, alignStyle]}>
              {toEnglishDigits(item.phone || '—')} • {t.cycleLabel}:{' '}
              {toEnglishDigits(item.cycleDays || 30)} {t.daysUnit}
            </Text>
          </View>
          <View style={[styles.badge, badgeStyle]}>
            <Text style={styles.badgeText}>{statusText}</Text>
          </View>
        </View>

        <View style={[styles.infoRow, rowDir]}>
          <Text style={[dueTextStyle, alignStyle]}>
            {t.dueDateLabel}: {toEnglishDigits(item.dueDate)}
          </Text>
          <Text
            style={[
              debtVal > 0 ? styles.debtActive : styles.debtText,
              alignStyle,
            ]}
          >
            {t.debtLabel}: {toEnglishDigits(debtVal)} {t.iqdUnit}
          </Text>
        </View>

        {item.notes ? (
          <Text style={[styles.notesText, alignStyle]}>
            {t.notesLabel}: {item.notes}
          </Text>
        ) : null}

        <View style={[styles.actionsRow, rowDir]}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => openRenewModal(item)}
          >
            <Text style={styles.actionBtnText}>{t.renewBtn}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleSendWhatsApp(item)}
          >
            <Text style={styles.actionBtnText}>{t.whatsappBtn}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => openEditModal(item)}
          >
            <Text style={styles.actionBtnText}>{t.editBtn}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.deleteBtn]}
            onPress={() => handleDeleteSubscriber(item)}
          >
            <Text style={styles.actionBtnText}>{t.deleteBtn}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (!account) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor="#0b1120" />
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.loginContainer}
            keyboardShouldPersistTaps="handled"
          >
            {renderLanguageSwitch()}
            <View style={styles.loginCard}>
              <Text style={[styles.appTitle, alignStyle]}>{t.appName}</Text>
              <Text style={[styles.loginTitle, alignStyle]}>{t.loginTitle}</Text>
              <Text style={[styles.loginSubtitle, alignStyle]}>
                {t.loginSubtitle}
              </Text>

              <Text style={[styles.fieldLabel, alignStyle]}>{t.emailLabel}</Text>
              <TextInput
                style={[styles.input, alignStyle]}
                value={emailInput}
                onChangeText={setEmailInput}
                placeholder={t.emailPlaceholder}
                placeholderTextColor="#64748b"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />

              <Text style={[styles.fieldLabel, alignStyle]}>
                {t.stationNameLabel}
              </Text>
              <TextInput
                style={[styles.input, alignStyle]}
                value={stationNameInput}
                onChangeText={setStationNameInput}
                placeholder={t.stationNamePlaceholder}
                placeholderTextColor="#64748b"
              />

              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={handleLogin}
              >
                <Text style={styles.primaryBtnText}>{t.enterBtn}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0b1120" />
      <View style={styles.flexOne}>
        {renderLanguageSwitch()}

        <View style={[styles.topBar, rowDir]}>
          <View style={styles.topBarInfo}>
            <Text style={[styles.topTitle, alignStyle]}>
              {account.stationName || t.appName}
            </Text>
            <Text style={[styles.topEmail, alignStyle]}>{account.email}</Text>
          </View>
          <TouchableOpacity
            style={styles.switchBtn}
            onPress={handleSwitchAccount}
          >
            <Text style={styles.switchBtnText}>{t.switchAccount}</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.statsRow, rowDir]}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{toEnglishDigits(stats.total)}</Text>
            <Text style={styles.statLabel}>{t.totalSubs}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, styles.warnText]}>
              {toEnglishDigits(stats.dueSoon)}
            </Text>
            <Text style={styles.statLabel}>{t.dueSoon}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, styles.dangerText]}>
              {toEnglishDigits(stats.overdue)}
            </Text>
            <Text style={styles.statLabel}>{t.overdue}</Text>
          </View>
        </View>

        <View style={[styles.searchAddRow, rowDir]}>
          <TextInput
            style={[styles.searchInput, alignStyle]}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t.searchPlaceholder}
            placeholderTextColor="#64748b"
          />
          <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
            <Text style={styles.addBtnText}>{t.addSubscriber}</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.filterRow, rowDir]}>
          <TouchableOpacity
            style={[
              styles.filterChip,
              filterMode === 'all' && styles.filterChipActive,
            ]}
            onPress={() => setFilterMode('all')}
          >
            <Text
              style={[
                styles.filterChipText,
                filterMode === 'all' && styles.filterChipTextActive,
              ]}
            >
              {t.filterAll}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterChip,
              filterMode === 'due' && styles.filterChipActive,
            ]}
            onPress={() => setFilterMode('due')}
          >
            <Text
              style={[
                styles.filterChipText,
                filterMode === 'due' && styles.filterChipTextActive,
              ]}
            >
              {t.filterDue}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterChip,
              filterMode === 'debt' && styles.filterChipActive,
            ]}
            onPress={() => setFilterMode('debt')}
          >
            <Text
              style={[
                styles.filterChipText,
                filterMode === 'debt' && styles.filterChipTextActive,
              ]}
            >
              {t.filterDebt}
            </Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={filteredSubscribers}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderSubscriber}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>{t.emptyTitle}</Text>
              <Text style={styles.emptyDesc}>{t.emptyDesc}</Text>
            </View>
          }
        />

        <Modal
          visible={editorVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setEditorVisible(false)}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setEditorVisible(false)}
          >
            <Pressable style={styles.modalCard} onPress={() => {}}>
              <ScrollView keyboardShouldPersistTaps="handled">
                <Text style={[styles.modalTitle, alignStyle]}>
                  {editingSub ? t.editSubscriberTitle : t.addSubscriberTitle}
                </Text>

                <Text style={[styles.fieldLabel, alignStyle]}>
                  {t.nameLabel}
                </Text>
                <TextInput
                  style={[styles.input, alignStyle]}
                  value={formName}
                  onChangeText={setFormName}
                  placeholder={t.namePlaceholder}
                  placeholderTextColor="#64748b"
                />

                <Text style={[styles.fieldLabel, alignStyle]}>
                  {t.phoneLabel}
                </Text>
                <TextInput
                  style={[styles.input, alignStyle]}
                  value={formPhone}
                  onChangeText={setFormPhone}
                  placeholder={t.phonePlaceholder}
                  placeholderTextColor="#64748b"
                  keyboardType="phone-pad"
                />

                <Text style={[styles.fieldLabel, alignStyle]}>
                  {t.cycleDaysLabel}
                </Text>
                <TextInput
                  style={[styles.input, alignStyle]}
                  value={formCycleDays}
                  onChangeText={setFormCycleDays}
                  placeholder="30"
                  placeholderTextColor="#64748b"
                  keyboardType="numeric"
                />

                <Text style={[styles.fieldLabel, alignStyle]}>
                  {t.debtAmountLabel}
                </Text>
                <TextInput
                  style={[styles.input, alignStyle]}
                  value={formDebt}
                  onChangeText={setFormDebt}
                  placeholder="0"
                  placeholderTextColor="#64748b"
                  keyboardType="numeric"
                />

                <Text style={[styles.fieldLabel, alignStyle]}>
                  {t.dueDateInputLabel}
                </Text>
                <TextInput
                  style={[styles.input, alignStyle]}
                  value={formDueDate}
                  onChangeText={setFormDueDate}
                  placeholder="2026-12-30"
                  placeholderTextColor="#64748b"
                />

                <Text style={[styles.fieldLabel, alignStyle]}>
                  {t.notesInputLabel}
                </Text>
                <TextInput
                  style={[styles.input, alignStyle]}
                  value={formNotes}
                  onChangeText={setFormNotes}
                  placeholder={t.notesPlaceholder}
                  placeholderTextColor="#64748b"
                />

                <View style={[styles.modalActions, rowDir]}>
                  <TouchableOpacity
                    style={styles.primaryBtnFlex}
                    onPress={handleSaveSubscriber}
                  >
                    <Text style={styles.primaryBtnText}>{t.saveBtn}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.secondaryBtnFlex}
                    onPress={() => setEditorVisible(false)}
                  >
                    <Text style={styles.secondaryBtnText}>{t.cancelBtn}</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>

        <Modal
          visible={renewModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setRenewModalVisible(false)}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setRenewModalVisible(false)}
          >
            <Pressable style={styles.modalCard} onPress={() => {}}>
              <Text style={[styles.modalTitle, alignStyle]}>{t.renewTitle}</Text>
              <Text style={[styles.subMeta, alignStyle]}>
                {renewTarget?.name} — {t.renewSubtitlePrefix}{' '}
                {toEnglishDigits(renewTarget?.cycleDays || 30)} {t.daysUnit}
              </Text>

              <Text style={[styles.fieldLabel, alignStyle]}>
                {t.renewDebtLabel}
              </Text>
              <TextInput
                style={[styles.input, alignStyle]}
                value={renewDebtInput}
                onChangeText={setRenewDebtInput}
                placeholder="0"
                placeholderTextColor="#64748b"
                keyboardType="numeric"
              />

              <View style={[styles.modalActions, rowDir]}>
                <TouchableOpacity
                  style={styles.primaryBtnFlex}
                  onPress={handleConfirmRenew}
                >
                  <Text style={styles.primaryBtnText}>{t.confirmRenewBtn}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.secondaryBtnFlex}
                  onPress={() => setRenewModalVisible(false)}
                >
                  <Text style={styles.secondaryBtnText}>{t.cancelBtn}</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0b1120',
  },
  flexOne: {
    flex: 1,
  },
  loginContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 18,
  },
  loginCard: {
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  appTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#38bdf8',
  },
  loginTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#f8fafc',
    marginTop: 6,
  },
  loginSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 4,
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#cbd5e1',
    marginTop: 10,
    marginBottom: 5,
  },
  input: {
    backgroundColor: '#0b1120',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#f8fafc',
    fontSize: 14,
  },
  primaryBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 18,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  langRow: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
    gap: 8,
  },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  langChipActive: {
    backgroundColor: '#0369a1',
    borderColor: '#38bdf8',
  },
  langChipText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  langChipTextActive: {
    color: '#ffffff',
  },
  topBar: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  topBarInfo: {
    flex: 1,
  },
  topTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#f8fafc',
  },
  topEmail: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  switchBtn: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  switchBtnText: {
    color: '#e2e8f0',
    fontSize: 12,
    fontWeight: '600',
  },
  statsRow: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#111827',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1f2937',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#38bdf8',
  },
  statLabel: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  warnText: {
    color: '#f59e0b',
  },
  dangerText: {
    color: '#f87171',
  },
  searchAddRow: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 8,
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#f8fafc',
    fontSize: 13,
  },
  addBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  filterRow: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  filterChipActive: {
    backgroundColor: '#0f766e',
    borderColor: '#2dd4bf',
  },
  filterChipText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  listContent: {
    padding: 14,
    paddingBottom: 32,
    gap: 10,
  },
  card: {
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  cardHeader: {
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  cardHeaderText: {
    flex: 1,
  },
  subName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#f8fafc',
  },
  subMeta: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 3,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeOk: {
    backgroundColor: '#064e3b',
  },
  badgeWarn: {
    backgroundColor: '#78350f',
  },
  badgeDanger: {
    backgroundColor: '#7f1d1d',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  infoRow: {
    marginTop: 10,
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 12,
    color: '#cbd5e1',
  },
  debtText: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  debtActive: {
    color: '#f87171',
    fontWeight: '700',
  },
  notesText: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 6,
  },
  actionsRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionBtn: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  deleteBtn: {
    backgroundColor: '#450a0a',
    borderColor: '#991b1b',
  },
  actionBtnText: {
    color: '#f1f5f9',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyBox: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#cbd5e1',
  },
  emptyDesc: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    maxHeight: '88%',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 6,
  },
  modalActions: {
    marginTop: 16,
    gap: 10,
  },
  primaryBtnFlex: {
    flex: 1,
    backgroundColor: '#0284c7',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  secondaryBtnFlex: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  secondaryBtnText: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '600',
  },
});
