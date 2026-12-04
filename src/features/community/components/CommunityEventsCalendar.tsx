import { useMemo, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';

import { styles } from './CommunityEventsCalendar.styles';
import { IconButton } from '../../../components/IconButton';
import type { CommunityEvent } from '../events.types';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

interface CommunityEventsCalendarProps {
  events: CommunityEvent[];
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
}

function getCalendarDays(month: Date) {
  const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
  const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cellCount = Math.ceil((firstOfMonth.getDay() + dayCount) / 7) * 7;
  const firstCell = new Date(month.getFullYear(), month.getMonth(), 1 - firstOfMonth.getDay());

  return Array.from(
    { length: cellCount },
    (_, index) =>
      new Date(firstCell.getFullYear(), firstCell.getMonth(), firstCell.getDate() + index),
  );
}

// The Sunday-to-Saturday week containing the date, for the collapsed calendar.
export function getWeekDays(date: Date) {
  const sunday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay());
  return Array.from(
    { length: 7 },
    (_, index) => new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + index),
  );
}

function isSameDate(first: Date, second: Date) {
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

function hasEvent(date: Date, events: CommunityEvent[]) {
  return events.some((event) => {
    const startsAt = new Date(event.startTime);
    return isSameDate(date, startsAt);
  });
}

export function CommunityEventsCalendar({
  events,
  selectedDate,
  onSelectDate,
}: CommunityEventsCalendarProps) {
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1),
  );
  // Collapsed by default so events, not a month grid, fill the first screen.
  const [expanded, setExpanded] = useState(false);
  const calendarDays = useMemo(
    () => (expanded ? getCalendarDays(visibleMonth) : getWeekDays(selectedDate)),
    [expanded, visibleMonth, selectedDate],
  );
  const headerMonth = expanded ? visibleMonth : selectedDate;

  function changeWeek(offset: number) {
    selectDate(
      new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate() + offset * 7,
      ),
    );
  }

  function changeMonth(offset: number) {
    const nextMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + offset, 1);
    const lastDay = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate();

    setVisibleMonth(nextMonth);
    onSelectDate(
      new Date(
        nextMonth.getFullYear(),
        nextMonth.getMonth(),
        Math.min(selectedDate.getDate(), lastDay),
      ),
    );
  }

  function selectDate(date: Date) {
    setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    onSelectDate(date);
  }

  return (
    <View style={styles.card}>
      <View style={styles.monthHeader}>
        <Text style={styles.monthTitle}>
          {MONTH_NAMES[headerMonth.getMonth()]} {headerMonth.getFullYear()}
        </Text>
        <View style={styles.navigation}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            hitSlop={8}
            onPress={() => setExpanded((current) => !current)}
          >
            <Text style={styles.toggleLabel}>{expanded ? 'Show week' : 'Show month'}</Text>
          </Pressable>
          <IconButton
            accessibilityLabel={expanded ? 'Previous month' : 'Previous week'}
            buttonStyle={styles.navigationButton}
            iconSource={
              require('../../../../assets/community/chevron-left.png') as ImageSourcePropType
            }
            iconStyle={styles.navigationIcon}
            onPress={() => (expanded ? changeMonth(-1) : changeWeek(-1))}
          />
          <IconButton
            accessibilityLabel={expanded ? 'Next month' : 'Next week'}
            buttonStyle={styles.navigationButton}
            iconSource={
              require('../../../../assets/community/chevron-right.png') as ImageSourcePropType
            }
            iconStyle={styles.navigationIcon}
            onPress={() => (expanded ? changeMonth(1) : changeWeek(1))}
          />
        </View>
      </View>
      <View style={styles.weekdays}>
        {WEEKDAYS.map((weekday) => (
          <Text key={weekday} style={styles.weekday}>
            {weekday}
          </Text>
        ))}
      </View>
      <View style={styles.days}>
        {calendarDays.map((date) => {
          const isSelected = isSameDate(date, selectedDate);
          // A week can span two months; only the month grid dims days outside its month.
          const isCurrentMonth = !expanded || date.getMonth() === visibleMonth.getMonth();
          const accessibilityDate = `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;

          return (
            <View
              key={`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`}
              style={styles.daySlot}
            >
              <Pressable
                accessibilityLabel={`Select ${accessibilityDate}`}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => selectDate(date)}
                style={({ pressed }) => [
                  styles.dayButton,
                  isSelected && styles.selectedDay,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.dayNumber,
                    !isCurrentMonth && styles.outsideMonth,
                    isSelected && styles.selectedDayNumber,
                    hasEvent(date, events) && styles.eventDayNumber,
                  ]}
                >
                  {date.getDate()}
                </Text>
                {hasEvent(date, events) ? (
                  <Image
                    accessible={false}
                    accessibilityIgnoresInvertColors
                    source={
                      require('../../../../assets/community/event-dot.png') as ImageSourcePropType
                    }
                    style={styles.eventDot}
                  />
                ) : null}
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}
