import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { Colors } from '../../../constants/colors';
import type {
  HomeDashboardEvent,
  HomeDashboardNotification,
  HomeOrganizationActivity,
} from '../dashboard';
import { DiscoverClubs } from './DiscoverClubs';
import { styles } from './HomeDashboardSections.styles';
import { HomeNotificationsModal } from './HomeNotificationsModal';

interface HomeDashboardSectionsProps {
  notifications: HomeDashboardNotification[];
  events: HomeDashboardEvent[];
  organizationActivity: HomeOrganizationActivity[];
  loading: boolean;
  error: string | null;
  notificationsVisible: boolean;
  onOpenNotifications: () => void;
  onCloseNotifications: () => void;
  onSelectNotification: (notification: HomeDashboardNotification) => void;
  onSelectClub: (clubId: string) => void;
}

export function HomeDashboardSections({
  notifications,
  events,
  organizationActivity,
  loading,
  error,
  notificationsVisible,
  onOpenNotifications,
  onCloseNotifications,
  onSelectNotification,
  onSelectClub,
}: HomeDashboardSectionsProps) {
  const featuredNotification = notifications[0];
  // Only the first load shows spinners; a refresh keeps what's already on screen.
  const firstLoad =
    loading && !notifications.length && !events.length && !organizationActivity.length;
  const spinner = (label: string) => (
    <ActivityIndicator accessibilityLabel={label} color={Colors.primary} style={styles.loading} />
  );

  return (
    <>
      {error ? (
        <Text accessibilityRole="alert" style={styles.errorMessage}>
          {error}
        </Text>
      ) : null}
      <View style={styles.section}>
        <SectionHeading title="Notifications" action="View all" onPress={onOpenNotifications} />
        {firstLoad ? (
          spinner('Loading notifications')
        ) : featuredNotification ? (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens it"
            accessibilityLabel={featuredNotification.title}
            onPress={() => onSelectNotification(featuredNotification)}
            style={({ pressed }) => [styles.notificationCard, pressed && styles.pressed]}
          >
            <View style={styles.notificationIcon}>
              <Text style={styles.notificationIconText}>!</Text>
            </View>
            <View style={styles.notificationCopy}>
              <Text style={styles.notificationTitle}>{featuredNotification.title}</Text>
              <Text numberOfLines={2} style={styles.notificationDetail}>
                {featuredNotification.detail}
              </Text>
            </View>
            {featuredNotification.unread ? <View style={styles.unreadDot} /> : null}
          </Pressable>
        ) : (
          <Text style={styles.emptyMessage}>You’re all caught up.</Text>
        )}
      </View>

      <DiscoverClubs />

      <View style={styles.section}>
        <SectionHeading title="Upcoming events" />
        {firstLoad ? (
          spinner('Loading upcoming events')
        ) : events.length ? (
          <ScrollView
            contentContainerStyle={styles.horizontalCards}
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            {events.map((event) => (
              <View key={event.id} style={styles.eventCard}>
                <View style={styles.eventDate}>
                  <Text style={styles.eventDateLabel}>{event.dateLabel}</Text>
                </View>
                <Text numberOfLines={2} style={styles.eventTitle}>
                  {event.title}
                </Text>
                <Text style={styles.eventTime}>{event.timeLabel}</Text>
                <Text numberOfLines={1} style={styles.eventLocation}>
                  {event.location}
                </Text>
                <Text style={styles.eventAttendees}>{event.attendeeLabel}</Text>
              </View>
            ))}
          </ScrollView>
        ) : (
          <Text style={styles.emptyMessage}>No upcoming events yet.</Text>
        )}
      </View>

      <View style={styles.section}>
        <SectionHeading title="Your clubs" />
        <View style={styles.activityList}>
          {firstLoad ? (
            spinner('Loading your clubs')
          ) : organizationActivity.length ? (
            organizationActivity.map((item) => (
              <Pressable
                accessibilityLabel={`View ${item.organization}`}
                accessibilityRole="button"
                key={item.id}
                onPress={() => onSelectClub(item.clubId)}
                style={styles.activityRow}
              >
                <View style={styles.organizationAvatar}>
                  <Text style={styles.organizationInitials}>{item.initials}</Text>
                </View>
                <View style={styles.activityCopy}>
                  <Text style={styles.organizationName}>{item.organization}</Text>
                  <Text style={styles.activityDescription}>{item.activity}</Text>
                </View>
                <Text style={styles.activityTime}>{item.timeLabel}</Text>
              </Pressable>
            ))
          ) : (
            <Text style={styles.emptyMessage}>You haven’t joined any clubs yet.</Text>
          )}
        </View>
      </View>

      <HomeNotificationsModal
        notifications={notifications}
        onClose={onCloseNotifications}
        onSelect={onSelectNotification}
        visible={notificationsVisible}
      />
    </>
  );
}

function SectionHeading({
  title,
  action,
  onPress,
}: {
  title: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && onPress ? (
        <Pressable accessibilityRole="button" onPress={onPress}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
