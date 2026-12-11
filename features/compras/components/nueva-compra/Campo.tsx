import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, TextInput, View } from 'react-native';

import { styles } from './styles';

export interface CampoProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  maxLength?: number;
  multiline?: boolean;
  keyboardType?: 'default' | 'numeric';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  borderColor: string;
  surfaceMuted: string;
  textPrimary: string;
  textSecondary: string;
}

export function Campo({
  label,
  value,
  onChangeText,
  placeholder,
  maxLength,
  multiline,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  borderColor,
  surfaceMuted,
  textPrimary,
  textSecondary,
}: CampoProps) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={[styles.fieldLabel, { color: textSecondary }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={textSecondary}
        maxLength={maxLength}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        style={[
          styles.fieldInput,
          multiline && styles.fieldInputMultiline,
          { backgroundColor: surfaceMuted, borderColor, color: textPrimary },
        ]}
        accessibilityLabel={label}
      />
    </View>
  );
}

export interface FechaFieldProps {
  label: string;
  value: string;
  placeholder: string;
  onPress: () => void;
  accessibilityLabel: string;
  borderColor: string;
  surfaceMuted: string;
  textPrimary: string;
  textSecondary: string;
  errorColor: string;
  required?: boolean;
  error?: boolean;
}

export function FechaField({
  label,
  value,
  placeholder,
  onPress,
  accessibilityLabel,
  borderColor,
  surfaceMuted,
  textPrimary,
  textSecondary,
  errorColor,
  required,
  error,
}: FechaFieldProps) {
  return (
    <View>
      <Text style={[styles.fieldLabel, { color: textSecondary }]} numberOfLines={1}>
        {label}
        {required ? <Text style={{ color: errorColor }}> *</Text> : null}
      </Text>
      <Pressable
        onPress={onPress}
        style={[
          styles.fieldInput,
          styles.fechaField,
          { backgroundColor: surfaceMuted, borderColor: error ? errorColor : borderColor },
        ]}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        <Text
          style={[styles.fechaFieldText, { color: value ? textPrimary : textSecondary }]}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
        <Ionicons name="calendar-outline" size={18} color={value ? textPrimary : textSecondary} />
      </Pressable>
    </View>
  );
}
