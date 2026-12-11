import { Tabs, type TabItem } from '@/components/ui/Tabs';

export type FilterTabItem<T extends string> = TabItem<T>;

const DATE_FILTER_KEY = 'dateFilter';

type FilterTabsProps<T extends string> = {
  tabs: FilterTabItem<T>[];
  activeKey: T;
  onTabPress: (key: T) => void;
  accentColor: string;
  cardBg: string;
  textSecondary: string;
  borderColor: string;

  accentText?: string;

scrollable?: boolean;

  wrap?: boolean;

  leadingChildren?: React.ReactNode;

dateFilterLabel?: string;

  onDateFilterPress?: () => void;
};

export function FilterTabs<T extends string>({
  tabs,
  activeKey,
  onTabPress,
  accentColor,
  cardBg,
  textSecondary,
  borderColor,
  accentText,
  scrollable,
  wrap,
  leadingChildren,
  dateFilterLabel,
  onDateFilterPress,
}: FilterTabsProps<T>) {

  const allTabs: (FilterTabItem<T> | FilterTabItem<typeof DATE_FILTER_KEY>)[] = [
    ...tabs,
    ...(dateFilterLabel && onDateFilterPress
      ? [{ key: DATE_FILTER_KEY as T, label: dateFilterLabel, icon: 'calendar-outline' as any }]
      : []),
  ];

  const handleTabPress = (key: T) => {
    if (key === DATE_FILTER_KEY as T) {
      onDateFilterPress?.();
    } else {
      onTabPress(key);
    }
  };

  return (
    <Tabs
      variant="pills"
      tabs={allTabs as FilterTabItem<T>[] as TabItem<T>[]}
      activeKey={activeKey}
      onChange={handleTabPress}
      accentColor={accentColor}
      accentText={accentText}
      cardBg={cardBg}
      textSecondary={textSecondary}
      borderColor={borderColor}
      scrollable={scrollable}
      wrap={wrap}
      leadingChildren={leadingChildren}
    />
  );
}
