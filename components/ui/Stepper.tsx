import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useAccentColor } from '@/hooks/useAccentColor';
import { FontFamily } from '@/constants/fonts';

export interface StepperProps {

    steps: string[];

    currentStep: number;
    style?: StyleProp<ViewStyle>;
}

export const Stepper: React.FC<StepperProps> = ({ steps, currentStep, style }) => {
    const { accentColor, accentText, textPrimary, textSecondary, borderColor, surfaceMuted } =
        useAccentColor();

    return (
        <View
            style={[styles.container, style]}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 1, max: steps.length, now: currentStep }}
        >
            {steps.map((label, i) => {
                const numero = i + 1;
                const completado = numero < currentStep;
                const alcanzado = numero <= currentStep;
                const leftActivo = alcanzado;
                const rightActivo = completado;
                return (
                    <View key={label} style={styles.step}>
                        <View style={styles.track}>
                            <View
                                style={[
                                    styles.line,
                                    { backgroundColor: leftActivo ? accentColor : borderColor },
                                    i === 0 && styles.lineOculta,
                                ]}
                            />
                            <View
                                style={[
                                    styles.circle,
                                    {
                                        backgroundColor: alcanzado ? accentColor : surfaceMuted,
                                        borderColor: alcanzado ? accentColor : borderColor,
                                    },
                                ]}
                            >
                                {completado ? (
                                    <Ionicons name="checkmark" size={16} color={accentText} />
                                ) : (
                                    <Text
                                        maxFontSizeMultiplier={1.2}
                                        style={[
                                            styles.circleText,
                                            { color: alcanzado ? accentText : textSecondary },
                                        ]}
                                    >
                                        {numero}
                                    </Text>
                                )}
                            </View>
                            <View
                                style={[
                                    styles.line,
                                    { backgroundColor: rightActivo ? accentColor : borderColor },
                                    i === steps.length - 1 && styles.lineOculta,
                                ]}
                            />
                        </View>
                        <Text
                            numberOfLines={1}
                            maxFontSizeMultiplier={1.3}
                            style={[styles.label, { color: alcanzado ? textPrimary : textSecondary }]}
                        >
                            {label}
                        </Text>
                    </View>
                );
            })}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flexDirection: 'row', alignItems: 'flex-start' },
    step: { flex: 1, alignItems: 'center' },
    track: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
    line: { flex: 1, height: 2 },
    lineOculta: { backgroundColor: 'transparent' },
    circle: {
        width: 28,
        height: 28,
        borderRadius: 14,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    circleText: { fontFamily: FontFamily.semibold, fontSize: 13 },
    label: {
        marginTop: 6,
        fontFamily: FontFamily.medium,
        fontSize: 12,
        textAlign: 'center',
    },
});
