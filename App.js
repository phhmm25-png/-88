      <View style={[styles.actionsRow, rowDir]}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => handleRenewCycle(item)}
        >
          <Text style={styles.actionBtnText}>{t.renewCycle || 'تجديد دورة'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => openEditModal(item)}
        >
          <Text style={styles.actionBtnText}>{t.edit || 'تعديل'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => handleSendWhatsApp(item)}
        >
          <Text style={styles.actionBtnText}>واتساب</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, styles.deleteBtn]}
          onPress={() => handleDeleteSubscriber(item)}
        >
          <Text style={styles.actionBtnText}>{t.delete || 'حذف'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
