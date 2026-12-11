import { BorderRadius } from '@/constants/spacing';
import { StyleSheet, Text, View } from 'react-native';

interface AnticiposSummaryCardProps {
  totalPendiente: number;
  totalGeneral: number;
  itemCount: number;
  accentColor: string;
  accentOnSurface: string;
  cardBg: string;
  borderColor: string;
  textSecondary: string;
}

export function AnticiposSummaryCard({
  totalPendiente,
  totalGeneral,
  itemCount,
  accentColor,
  accentOnSurface,
  cardBg,
  borderColor,
  textSecondary,
}: AnticiposSummaryCardProps) {
  return (
    <View
      style={[
        styles.summaryCard,
        {
          backgroundColor: cardBg,
          borderColor,
          shadowColor: accentColor,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.2,
          shadowRadius: 12,
        },
      ]}
    >
      <Text style={[styles.summaryLabel, { color: textSecondary }]}>
        ANTICIPOS PENDIENTES
      </Text>
      <Text style={[styles.summaryAmount, { color: accentOnSurface }]}>
        ${totalPendiente.toLocaleString()}
      </Text>
      <View style={styles.summaryDetails}>
        <Text style={[styles.summaryDetail, { color: textSecondary }]}>
          Total: ${totalGeneral.toLocaleString()}
        </Text>
        <View
          style={{
            width: 1,
            height: 12,
            backgroundColor: borderColor,
            alignSelf: 'center',
          }}
        />
        <Text style={[styles.summaryDetail, { color: textSecondary }]}>
          Items: {itemCount}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: BorderRadius.card,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 8,
  },
  summaryAmount: {
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  summaryDetails: { flexDirection: 'row', gap: 16 },
  summaryDetail: { fontSize: 13 },
});
