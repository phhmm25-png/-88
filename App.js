      <View style={[styles.actionsRow, rowDir]}">
        <TouchableOpacity onPress="{()" style="{styles.actionBtn}"> handleRenewCycle(item)}
        >
          <Text style="{styles.actionBtnText}">{t.renewCycle || 'تجديد دورة'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress="{()" style="{styles.actionBtn}"> openEditModal(item)}
        >
          <Text style="{styles.actionBtnText}">{t.edit || 'تعديل'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress="{()" style="{styles.actionBtn}"> handleSendWhatsApp(item)}
        >
          <Text style="{styles.actionBtnText}">واتساب</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress="{()" style="{[styles.actionBtn," styles.deleteBtn]}> handleDeleteSubscriber(item)}
        >
          <Text style="{styles.actionBtnText}">{t.delete || 'حذف'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
