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
    setFormDueDate(formatEnglishDate(sub.dueDate));
    setFormNotes(sub.notes || '');
    setEditorVisible(true);
  };

  const handleSaveSubscriber = async () => {
    const cleanName = formName.trim();
    const cleanPhone = toEnglishDigits(formPhone).trim();
    const parsedCycle = Math.max(1, parseInt(toEnglishDigits(formCycleDays), 10) || 30);
    const parsedDebt = Math.max(0, parseFloat(toEnglishDigits(formDebt)) || 0);
    const cleanDue = formatEnglishDate(formDueDate);

    if (!cleanName) {
      Alert.alert(t.modalAddTitle, t.invalidName);
      return;
    }
    if (!cleanPhone) {
      Alert.alert(t.modalAddTitle, t.invalidPhone);
      return;
    }

    if (editingSub) {
      const updated = subscribers.map((item) =>
        item.id === editingSub.id
          ? {
              ...item,
              name: cleanName,
              phone: cleanPhone,
              cycleDays: parsedCycle,
              debt: parsedDebt,
              dueDate: cleanDue,
              notes: formNotes.trim(),
            }
          : item
      );
      await persistSubscribers(updated);
    } else {
      const newItem = {
        id: String(Date.now()),
        name: cleanName,
        phone: cleanPhone,
        cycleDays: parsedCycle,
        debt: parsedDebt,
        dueDate: cleanDue,
        notes: formNotes.trim(),
      };
      await persistSubscribers([newItem, ...subscribers]);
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
    const cycle = Math.max(1, parseInt(toEnglishDigits(renewTarget.cycleDays), 10) || 30);
    const nextDue = addDaysToDateString(renewTarget.dueDate, cycle);
    const updatedDebt = Math.max(0, parseFloat(toEnglishDigits(renewDebtInput)) || 0);

    const updatedList = subscribers.map((item) =>
      item.id === renewTarget.id
        ? {
            ...item,
            dueDate: nextDue,
            debt: updatedDebt,
          }
        : item
    );
    await persistSubscribers(updatedList);
    setRenewModalVisible(false);
    setRenewTarget(null);
  };

  const handleDeleteSubscriber = (sub) => {
    Alert.alert(t.deleteTitle, `${t.deleteConfirm}\n${sub.name}`, [
      { text: t.cancelBtn, style: 'cancel' },
      {
        text: t.delete,
        style: 'destructive',
        onPress: async () => {
          const filtered = subscribers.filter((item) => item.id !== sub.id);
          await persistSubscribers(filtered);
        },
      },
    ]);
  };

  const handleSendWhatsApp = async (sub) => {
    let rawPhone = toEnglishDigits(sub.phone || '').replace(/[^0-9]/g, '');
    if (rawPhone.startsWith('07')) {
      rawPhone = `964${rawPhone.slice(1)}`;
    }
    const stationTitle = account?.stationName || t.appName;
    const msg =
      lang === 'ar'
        ? `مرحباً ${sub.name}، تذكير من ${stationTitle}: موعد التجديد ${formatEnglishDate(
            sub.dueDate
          )}، والرصيد/الدين الحالي ${formatEnglishNumber(sub.debt)} د.ع.`
        : `Hello ${sub.name}, reminder from ${stationTitle}: due date ${formatEnglishDate(
            sub.dueDate
          )}, current debt ${formatEnglishNumber(sub.debt)} IQD.`;

    const url = `https://wa.me/${rawPhone}?text=${encodeURIComponent(msg)}`;
    try {
      await Linking.openURL(url);
    } catch (err) {
      Alert.alert(t.whatsapp, t.whatsappError);
    }
  };
  const renderLanguageSwitch = () => (
    <View style={[styles.langRow, rowDir]}>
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
  );

  if (!account) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#0b1120" />
        <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
          {renderLanguageSwitch()}
          <View style={styles.authCard}>
            <Text style={[styles.appTitle, alignStyle]}>{t.appName}</Text>
            <Text style={[styles.appSubtitle, alignStyle]}>{t.subtitle}</Text>

            <View style={styles.divider} />

            <Text style={[styles.sectionTitle, alignStyle]}>{t.loginTitle}</Text>
            <Text style={[styles.authDesc, alignStyle]}>{t.loginDesc}</Text>

            <Text style={[styles.inputLabel, alignStyle]}>{t.emailLabel}</Text>
            <TextInput
              style={[styles.input, alignStyle]}
              value={emailInput}
              onChangeText={(val) => setEmailInput(toEnglishDigits(val))}
              placeholder={t.emailPlaceholder}
              placeholderTextColor="#64748b"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={[styles.inputLabel, alignStyle]}>{t.stationNameLabel}</Text>
            <TextInput
              style={[styles.input, alignStyle]}
              value={stationNameInput}
              onChangeText={setStationNameInput}
              placeholder={t.stationNamePlaceholder}
              placeholderTextColor="#64748b"
            />

            <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin}>
              <Text style={styles.primaryBtnText}>{t.loginBtn}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const cleanSearch = toEnglishDigits(searchQuery).toLowerCase().trim();

  const filteredSubscribers = subscribers.filter((sub) => {
    const cleanSubPhone = toEnglishDigits(sub.phone || '').toLowerCase();
    const cleanSubName = String(sub.name || '').toLowerCase();
    const matchesSearch =
      !cleanSearch ||
      cleanSubName.includes(cleanSearch) ||
      cleanSubPhone.includes(cleanSearch);

    if (!matchesSearch) return false;

    const rem = getRemainingDays(sub.dueDate);
    if (filterMode === 'due') return rem <= 3;
    if (filterMode === 'debt') return (Number(sub.debt) || 0) > 0;
    return true;
  });

  const totalDebt = subscribers.reduce((sum, s) => sum + (Number(s.debt) || 0), 0);
  const dueSoonCount = subscribers.filter((s) => getRemainingDays(s.dueDate) <= 3).length;

  const renderSubscriber = ({ item }) => {
    const remDays = getRemainingDays(item.dueDate);
    const isOverdue = remDays < 0;
    const isDueSoon = remDays >= 0 && remDays <= 3;
    const debtVal = Number(item.debt) || 0;

    return (
      <View style={styles.card}>
        <View style={[styles.cardHeader, rowDir]}>
          <View style={styles.cardHeaderText}>
            <Text style={[styles.subName, alignStyle]}>{item.name}</Text>
            <Text style={[styles.subMeta, alignStyle]}>
              {t.phoneLabel}
              {toEnglishDigits(item.phone || '-')}
              {t.cycleCard}
              {toEnglishDigits(item.cycleDays || 30)}
              {t.dayUnit}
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
                ? `${t.overdueShort}${toEnglishDigits(Math.abs(remDays))}${t.dayShort}`
                : remDays === 0
                ? t.todayLabel
                : `${toEnglishDigits(remDays)}${t.dayShort} ${t.remLeft}`}
            </Text>
          </View>
        </View>

        <View style={[styles.infoRow, rowDir]}>
          <Text style={styles.infoText}>
            {t.dueDateLabel}
            {formatEnglishDate(item.dueDate)}
          </Text>
          <Text style={[styles.debtText, debtVal > 0 && styles.debtActive]}>
            {t.debtLabel}
            {formatEnglishNumber(debtVal)}
            {t.currency}
          </Text>
        </View>

        {item.notes ? (
          <Text style={[styles.notesText, alignStyle]}>
            {t.noteLabel}
            {item.notes}
          </Text>
        ) : null}

        <View style={[styles.actionsRow, rowDir]}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => openRenewModal(item)}
          >
            <Text style={styles.actionBtnText}>{t.renewCycle}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => openEditModal(item)}
          >
            <Text style={styles.actionBtnText}>{t.edit}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleSendWhatsApp(item)}
          >
            <Text style={styles.actionBtnText}>{t.whatsapp}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.deleteBtn]}
            onPress={() => handleDeleteSubscriber(item)}
          >
            <Text style={styles.actionBtnText}>{t.delete}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0b1120" />

      <View style={[styles.topBar, rowDir]}>
        <View style={styles.topBarInfo}>
          <Text style={[styles.topTitle, alignStyle]} numberOfLines={1}>
            {account.stationName || t.appName}
          </Text>
          <Text style={[styles.topEmail, alignStyle]} numberOfLines={1}>
            {account.email}
          </Text>
        </View>

        <TouchableOpacity style={styles.switchBtn} onPress={handleSwitchAccount}>
          <Text style={styles.switchBtnText}>{t.switchAccount}</Text>
        </TouchableOpacity>
      </View>

      {renderLanguageSwitch()}

      <View style={[styles.statsRow, rowDir]}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{formatEnglishNumber(subscribers.length)}</Text>
          <Text style={styles.statLabel}>{t.totalSubscribers}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statValue, styles.warnText]}>
            {formatEnglishNumber(dueSoonCount)}
          </Text>
          <Text style={styles.statLabel}>{t.dueSoonCount}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statValue, styles.dangerText]}>
            {formatEnglishNumber(totalDebt)}
          </Text>
          <Text style={styles.statLabel}>{t.totalDebts}</Text>
        </View>
      </View>

      <View style={[styles.searchAddRow, rowDir]}>
        <TextInput
          style={[styles.searchInput, alignStyle]}
          value={searchQuery}
          onChangeText={(val) => setSearchQuery(toEnglishDigits(val))}
          placeholder={t.searchPlaceholder}
          placeholderTextColor="#64748b"
        />
        <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
          <Text style={styles.addBtnText}>{t.addSubscriber}</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.filterRow, rowDir]}>
        {[
          { key: 'all', label: t.filterAll },
          { key: 'due', label: t.filterDue },
          { key: 'debt', label: t.filterDebt },
        ].map((chip) => (
          <TouchableOpacity
            key={chip.key}
            style={[styles.filterChip, filterMode === chip.key && styles.filterChipActive]}
            onPress={() => setFilterMode(chip.key)}
          >
            <Text
              style={[
                styles.filterChipText,
                filterMode === chip.key && styles.filterChipTextActive,
              ]}
            >
              {chip.label}
            </Text>
          </TouchableOpacity>
        ))}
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
        animationType="slide"
        transparent
        onRequestClose={() => setEditorVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={[styles.modalTitle, alignStyle]}>
                {editingSub ? t.modalEditTitle : t.modalAddTitle}
              </Text>

              <Text style={[styles.inputLabel, alignStyle]}>{t.nameField}</Text>
              <TextInput
                style={[styles.input, alignStyle]}
                value={formName}
                onChangeText={setFormName}
                placeholder={t.namePlaceholder}
                placeholderTextColor="#64748b"
              />

              <Text style={[styles.inputLabel, alignStyle]}>{t.phoneField}</Text>
              <TextInput
                style={[styles.input, alignStyle]}
                value={formPhone}
                onChangeText={(val) => setFormPhone(toEnglishDigits(val))}
                placeholder={t.phonePlaceholder}
                placeholderTextColor="#64748b"
                keyboardType="phone-pad"
              />

              <Text style={[styles.inputLabel, alignStyle]}>{t.cycleField}</Text>
              <TextInput
                style={[styles.input, alignStyle]}
                value={formCycleDays}
                onChangeText={(val) => setFormCycleDays(toEnglishDigits(val))}
                placeholder={t.cyclePlaceholder}
                placeholderTextColor="#64748b"
                keyboardType="numeric"
              />

              <Text style={[styles.inputLabel, alignStyle]}>{t.dueDateField}</Text>
              <TextInput
                style={[styles.input, alignStyle]}
                value={formDueDate}
                onChangeText={(val) => setFormDueDate(toEnglishDigits(val))}
                placeholder={t.dueDatePlaceholder}
                placeholderTextColor="#64748b"
              />

              <Text style={[styles.inputLabel, alignStyle]}>{t.debtField}</Text>
              <TextInput
                style={[styles.input, alignStyle]}
                value={formDebt}
                onChangeText={(val) => setFormDebt(toEnglishDigits(val))}
                placeholder={t.debtPlaceholder}
                placeholderTextColor="#64748b"
                keyboardType="numeric"
              />

              <Text style={[styles.inputLabel, alignStyle]}>{t.notesField}</Text>
              <TextInput
                style={[styles.input, alignStyle]}
                value={formNotes}
                onChangeText={setFormNotes}
                placeholder={t.notesPlaceholder}
                placeholderTextColor="#64748b"
              />

              <View style={[styles.modalActions, rowDir]}>
                <TouchableOpacity style={styles.primaryBtnFlex} onPress={handleSaveSubscriber}>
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
          </View>
        </View>
      </Modal>

      <Modal
        visible={renewModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setRenewModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={[styles.modalTitle, alignStyle]}>{t.renewTitle}</Text>
            <Text style={[styles.authDesc, alignStyle]}>{t.renewHint}</Text>

            <Text style={[styles.inputLabel, alignStyle]}>{t.newDebtField}</Text>
            <TextInput
              style={[styles.input, alignStyle]}
              value={renewDebtInput}
              onChangeText={(val) => setRenewDebtInput(toEnglishDigits(val))}
              keyboardType="numeric"
              placeholderTextColor="#64748b"
            />

            <View style={[styles.modalActions, rowDir]}>
              <TouchableOpacity style={styles.primaryBtnFlex} onPress={handleConfirmRenew}>
                <Text style={styles.primaryBtnText}>{t.confirmRenew}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryBtnFlex}
                onPress={() => setRenewModalVisible(false)}
              >
                <Text style={styles.secondaryBtnText}>{t.cancelBtn}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1120',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0,
  },
  authScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 18,
  },
  authCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  appTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#f8fafc',
  },
  appSubtitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#1f2937',
    marginVertical: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#e2e8f0',
    marginBottom: 6,
  },
  authDesc: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 14,
    lineHeight: 20,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#cbd5e1',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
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
    fontSize: 15,
    fontWeight: '700',
  },
  langRow: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 8,
  },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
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
    fontSize: 16,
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
    fontSize: 15,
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
