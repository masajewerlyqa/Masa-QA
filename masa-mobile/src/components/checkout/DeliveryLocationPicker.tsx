import { StyleSheet, Text, View } from 'react-native';

import { theme } from '../../constants/theme';
import { ErrorBoundary } from '../ErrorBoundary';

export type DeliveryCoords = { latitude: number; longitude: number };

type Props = {
  value: DeliveryCoords | null;
  onChange: (coords: DeliveryCoords) => void;
  isArabic: boolean;
};

/**
 * Loads the MapLibre picker only when checkout renders it.
 *
 * A static import pulled the MapLibre native module into app start-up (via
 * RootNavigator -> CheckoutScreen), so any failure in it on a given device
 * blanked the whole app before the first screen. Requiring it here confines a
 * failure to this map, and the boundary shows a message instead.
 */
export function DeliveryLocationPicker(props: Props): React.JSX.Element {
  return (
    <ErrorBoundary fallback={<MapUnavailable isArabic={props.isArabic} />}>
      <LazyPicker {...props} />
    </ErrorBoundary>
  );
}

function LazyPicker(props: Props): React.JSX.Element {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { DeliveryLocationPicker: Impl } = require('./DeliveryLocationPickerImpl') as typeof import('./DeliveryLocationPickerImpl');
  return <Impl {...props} />;
}

function MapUnavailable({ isArabic }: { isArabic: boolean }): React.JSX.Element {
  return (
    <View style={styles.box}>
      <Text style={styles.text}>
        {isArabic
          ? 'تعذّر تحميل الخريطة على هذا الجهاز. يرجى إدخال العنوان بالتفصيل.'
          : 'The map could not load on this device. Please enter your address in detail.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    borderColor: theme.colors.border,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 120,
    padding: 16,
  },
  text: { color: theme.colors.masaGray, textAlign: 'center' },
});
