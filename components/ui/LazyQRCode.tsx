import React, { Suspense, lazy } from 'react';
import type { ImageSourcePropType, StyleProp, ViewStyle } from 'react-native';
import { ActivityIndicator, View } from 'react-native';

const QRCode = lazy(() => import('react-native-qrcode-svg'));

type QRCodeProps = {
  value: string;
  size?: number;
  color?: string;
  backgroundColor?: string;
  quietZone?: number;
  ecl?: 'L' | 'M' | 'Q' | 'H';
  logo?: ImageSourcePropType;
  logoSize?: number;
  logoBorderRadius?: number;
  logoBackgroundColor?: string;
  logoMargin?: number;
};

interface LazyQRCodeProps extends QRCodeProps {

  containerStyle?: StyleProp<ViewStyle>;
}

function QRPlaceholder({ size = 200 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F1F5F9',
        borderRadius: 12,
      }}
    >
      <ActivityIndicator size="small" color="#94A3B8" />
    </View>
  );
}

export function LazyQRCode({
  containerStyle,
  ...qrProps
}: LazyQRCodeProps) {
  return (
    <Suspense
      fallback={<QRPlaceholder size={qrProps.size} />}
    >
      <View style={containerStyle}>
        <QRCode {...qrProps} />
      </View>
    </Suspense>
  );
}
