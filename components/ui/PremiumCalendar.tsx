import { useAccentColor } from "@/hooks/useAccentColor";
import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback,useMemo,useState } from "react";
import { PanResponder,Pressable,StyleSheet,Text,View } from "react-native";
import { IconButton } from "@/components/ui/IconButton";
import { BorderRadius } from '@/constants/spacing';
import { FontFamily } from '@/constants/fonts';

interface CalendarEvent {
  date: string;
  type?: string;
  [key: string]: any;
}

interface PremiumCalendarProps {
  events: CalendarEvent[];
  selectedDates: string[];
  onDateToggle: (dateStr: string) => void;
  currentMonth?: Date;
  onMonthChange?: (date: Date) => void;

  fill?: boolean;
}

const WEEKDAYS = ["D", "L", "M", "M", "J", "V", "S"];

export const PremiumCalendar = ({
  events,
  selectedDates,
  onDateToggle,
  currentMonth: propCurrentMonth,
  onMonthChange,
  fill = false,
}: PremiumCalendarProps) => {
  const {
    accentColor,
    accentText,
    cardBg,
    borderColor,
    surfaceMuted,
    textPrimary,
    textSecondary, accentOnSurface, isDark} = useAccentColor();
  const [internalCurrentMonth, setInternalCurrentMonth] = useState(new Date());

  const currentMonth = propCurrentMonth || internalCurrentMonth;
  const setCurrentMonth = useCallback(
    (date: Date) => {
      if (onMonthChange) {
        onMonthChange(date);
      } else {
        setInternalCurrentMonth(date);
      }
    },
    [onMonthChange],
  );

const isMonthInFuture = useCallback((date: Date) => {
    const now = new Date();
    return (
      date.getFullYear() > now.getFullYear() ||
      (date.getFullYear() === now.getFullYear() && date.getMonth() > now.getMonth())
    );
  }, []);

  const goToMonth = useCallback(
    (delta: number) => {
      const target = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + delta, 1);
      if (delta > 0 && isMonthInFuture(target)) return;
      setCurrentMonth(target);
    },
    [currentMonth, isMonthInFuture, setCurrentMonth],
  );

  const canGoNext = !isMonthInFuture(
    new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1),
  );

const swipeResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_evt, gesture) =>
          Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5,
        onPanResponderRelease: (_evt, gesture) => {
          if (gesture.dx <= -50) goToMonth(1);
          else if (gesture.dx >= 50) goToMonth(-1);
        },
      }),
    [goToMonth],
  );

  const daysInMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  const typeColors: Record<string, string> = {
    asistencia: "#3B82F6",
    anticipo: "#EF4444",
    propina: "#F59E0B",
    hora_extra: "#8B5CF6",
    comision: "#10B981",
    servicio: accentColor,
    gratificacion: "#EC4899",
  };

  const getDateKey = useCallback((value: string) => {
    if (!value) return "";
    const normalized = value.replace(" ", "T");
    const [datePart] = normalized.split("T");
    if (datePart) return datePart;

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return "";
    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
  }, []);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, string[]>();

    events.forEach((event) => {
      const dateKey = getDateKey(event.date);
      if (!dateKey) return;

      const type = event.type || "otro";
      const currentTypes = map.get(dateKey) || [];
      if (!currentTypes.includes(type)) {
        currentTypes.push(type);
        map.set(dateKey, currentTypes);
      }
    });

    return map;
  }, [events, getDateKey]);

  const calendarDays = useMemo(() => {
    const days = [];
    const prevMonth = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      0,
    );
    const prevMonthDays = prevMonth.getDate();
    const startDay = firstDayOfMonth(currentMonth);

    for (let i = startDay - 1; i >= 0; i--) {
      const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, prevMonthDays - i);
      days.push({
        day: prevMonthDays - i,
        month: currentMonth.getMonth() - 1,
        year: currentMonth.getFullYear(),
        current: false,
        accessibilityLabel: `Día ${prevMonthDays - i} de ${date.toLocaleDateString("es-ES", { month: "long", year: "numeric" })}`,
      });
    }
    const count = daysInMonth(currentMonth);
    for (let i = 1; i <= count; i++) {
      const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), i);
      days.push({
        day: i,
        month: currentMonth.getMonth(),
        year: currentMonth.getFullYear(),
        current: true,
        accessibilityLabel: `Día ${i} de ${date.toLocaleDateString("es-ES", { month: "long", year: "numeric" })}`,
      });
    }
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, i);
      days.push({
        day: i,
        month: currentMonth.getMonth() + 1,
        year: currentMonth.getFullYear(),
        current: false,
        accessibilityLabel: `Día ${i} de ${date.toLocaleDateString("es-ES", { month: "long", year: "numeric" })}`,
      });
    }
    return days;
  }, [currentMonth]);

const presentTypes = useMemo(() => {
    const present = new Set<string>();
    calendarDays.forEach((d) => {
      if (!d.current) return;
      const dateStr = `${d.year}-${String(d.month + 1).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
      (eventsByDate.get(dateStr) || []).forEach((type) => present.add(type));
    });
    return present;
  }, [calendarDays, eventsByDate]);

  const getEventTypes = useCallback(
    (day: number, month: number, year: number) => {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      return eventsByDate.get(dateStr) || [];
    },
    [eventsByDate],
  );

  const isDateSelected = useCallback(
    (day: number, month: number, year: number) => {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      return selectedDates.includes(dateStr);
    },
    [selectedDates],
  );

  const handleDatePress = useCallback(
    (day: number, month: number, year: number) => {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      onDateToggle(dateStr);
    },
    [onDateToggle],
  );

  return (
    <View
      style={[styles.calendarCard, fill && styles.calendarCardFill, { backgroundColor: cardBg, borderColor }]}
      {...swipeResponder.panHandlers}
    >
      <View style={styles.calTop}>
        <View style={styles.calMonthBlock}>
          <Ionicons name="calendar-outline" size={18} color={accentOnSurface} />
          <Text
            style={[styles.calMonth, { color: textPrimary }]}
            numberOfLines={1}
          >
            {currentMonth.toLocaleDateString("es-ES", {
              month: "long",
              year: "numeric",
            })}
          </Text>
        </View>
        <View style={styles.calNav}>
          <IconButton
            icon="chevron-back"
            accessibilityLabel="Mes anterior"
            onPress={() => goToMonth(-1)}
            color={textPrimary}
            size={36}
            iconSize={18}
            backgroundColor={surfaceMuted}
          />
          <IconButton
            icon="chevron-forward"
            accessibilityLabel="Mes siguiente"
            onPress={() => goToMonth(1)}
            disabled={!canGoNext}
            color={textPrimary}
            size={36}
            iconSize={18}
            backgroundColor={surfaceMuted}
          />
        </View>
      </View>

      <View style={styles.weekDays}>
        {WEEKDAYS.map((d, i) => (
          <Text
            key={`${d}-${i}`}
            style={[styles.weekDayText, { color: textSecondary }]}
          >
            {d}
          </Text>
        ))}
      </View>

      <View style={[styles.daysGrid, fill && styles.daysGridFill]}>
        {calendarDays.map((d, i) => {
          const isSelected = isDateSelected(d.day, d.month, d.year);
          const isToday =
            new Date().getDate() === d.day &&
            new Date().getMonth() === d.month &&
            new Date().getFullYear() === d.year;
          const eventTypes = getEventTypes(d.day, d.month, d.year);
          const hasEvnt = eventTypes.length > 0;
          const visibleEventTypes = eventTypes.slice(0, 3);

          const dayNeonGlow = isDark && isSelected ? {
            shadowColor: accentColor,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.5,
            shadowRadius: 6,
            elevation: 4,
          } : {};

          return (
            <Pressable
              key={i}
              style={[styles.dayCell, fill && styles.dayCellFill]}
              onPress={() => handleDatePress(d.day, d.month, d.year)}
              accessibilityLabel={d.accessibilityLabel}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
            >
              <View
                style={[
                  styles.dayInner,
                  isSelected && { backgroundColor: accentColor },
                  isToday &&
                    !isSelected && {
                      borderWidth: 1.5,
                      borderColor: accentColor,
                    },
                  dayNeonGlow,
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    { color: d.current ? textPrimary : textSecondary },
                    !d.current && styles.dayTextMuted,
                    isSelected && { color: accentText },
                    isToday &&
                      !isSelected && { color: accentOnSurface, fontFamily: FontFamily.extrabold },
                  ]}
                >
                  {d.day}
                </Text>
                {hasEvnt && (
                  <View style={styles.eventDotsRow}>
                    {visibleEventTypes.map((type, index) => (
                      <View
                        key={`${type}-${index}`}
                        style={[
                          styles.eventDot,
                          {
                            backgroundColor: isSelected
                              ? accentText
                              : typeColors[type] || accentColor,
                          },
                        ]}
                      />
                    ))}
                    {eventTypes.length > visibleEventTypes.length && (
                      <View
                        style={[
                          styles.eventDot,
                          styles.eventDotMore,
                          { backgroundColor: isSelected ? accentText : textSecondary },
                        ]}
                      />
                    )}
                  </View>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>

      {presentTypes.size > 0 && (
        <View style={styles.legend}>
          {Object.entries(typeColors)
            .filter(([type]) => presentTypes.has(type))
            .map(([type, color]) => (
              <View
                key={type}
                style={[styles.legendItem, { backgroundColor: surfaceMuted }]}
              >
                <View style={[styles.legendDot, { backgroundColor: color }]} />
                <Text style={[styles.legendText, { color: textSecondary }]}>
                  {type === "hora_extra"
                    ? "Hora extra"
                    : type.charAt(0).toUpperCase() + type.slice(1)}
                </Text>
              </View>
            ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  calendarCard: {
    alignSelf: "stretch",
    marginHorizontal: 16,
    borderRadius: BorderRadius.card,
    paddingHorizontal: 12,
    paddingTop: 16,
    paddingBottom: 14,
    borderWidth: 1,
    marginTop: 12,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
  calendarCardFill: {
    flex: 1,
    marginBottom: 0,
  },
  calTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
    paddingHorizontal: 4,
    gap: 8,
  },
  calMonthBlock: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
  },
  calMonth: { fontSize: 17, fontFamily: FontFamily.extrabold, textTransform: "capitalize" },
  calNav: { flexDirection: "row", alignItems: "center", gap: 6 },
  weekDays: {
    flexDirection: "row",
    marginBottom: 6,
  },
  weekDayText: {
    flex: 1,
    fontSize: 11,
    fontFamily: FontFamily.extrabold,
    letterSpacing: 0.4,
    textAlign: "center",
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  daysGridFill: {
    flex: 1,
    alignContent: "stretch",
  },
  dayCell: {
    width: "14.2857%",
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  dayCellFill: {
    minHeight: 38,
  },
  dayInner: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  dayText: { fontSize: 14, fontFamily: FontFamily.semibold, lineHeight: 16 },
  dayTextMuted: { opacity: 0.45 },
  eventDotsRow: {
    flexDirection: "row",
    gap: 3,
    height: 4,
    alignItems: "center",
  },
  eventDot: { width: 4, height: 4, borderRadius: BorderRadius.full },
  eventDotMore: { opacity: 0.8 },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 14,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  legendDot: { width: 7, height: 7, borderRadius: BorderRadius.full },
  legendText: { fontSize: 11, fontFamily: FontFamily.semibold },
});
