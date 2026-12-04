import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import type { HomeDashboardNotification } from '../dashboard';
import { styles as dashboardStyles } from './HomeDashboardSections.styles';
import { styles } from './HomeNotificationsModal.styles';

interface HomeNotificationsModalProps {
  notifications: HomeDashboardNotification[];
  visible: boolean;
  onClose: () => void;
  onSelect: (notification: HomeDashboardNotification) => void;
}

export function HomeNotificationsModal({
  notifications,
  visible,
  onClose,
  onSelect,
}: HomeNotificationsModalProps) {
  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Notifications</Text>
            <Pressable
              accessibilityLabel="Close notifications"
              accessibilityRole="button"
              onPress={onClose}
            >
              <Text style={styles.closeLabel}>Done</Text>
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={styles.notificationListContent}
            style={styles.notificationList}
          >
            {notifications.length ? (
              notifications.map((notification) => (
                <Pressable
                  accessibilityHint="Opens it"
                  accessibilityLabel={notification.title}
                  accessibilityRole="button"
                  key={notification.id}
                  onPress={() => onSelect(notification)}
                  style={({ pressed }) => [styles.notification, pressed && dashboardStyles.pressed]}
                >
                  <View style={styles.notificationCopy}>
                    <Text style={dashboardStyles.notificationTitle}>{notification.title}</Text>
                    <Text style={dashboardStyles.notificationDetail}>{notification.detail}</Text>
                    <Text style={styles.time}>{notification.timeLabel}</Text>
                  </View>
                  {notification.unread ? <View style={dashboardStyles.unreadDot} /> : null}
                </Pressable>
              ))
            ) : (
              <Text style={dashboardStyles.emptyMessage}>You’re all caught up.</Text>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
