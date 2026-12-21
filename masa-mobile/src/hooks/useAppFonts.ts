import { useEffect, useState } from 'react';
import {
  PlayfairDisplay_400Regular,
  useFonts as usePlayfairFonts,
} from '@expo-google-fonts/playfair-display';
import {
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
  useFonts as useIbmFonts,
} from '@expo-google-fonts/ibm-plex-sans-arabic';

/** Start-up must never wait on fonts forever: fall back to system fonts. */
const FONT_TIMEOUT_MS = 4000;

export function useAppFonts(): { ready: boolean } {
  const [playfairLoaded, playfairError] = usePlayfairFonts({ PlayfairDisplay_400Regular });
  const [ibmLoaded, ibmError] = useIbmFonts({
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_600SemiBold,
    IBMPlexSansArabic_700Bold,
  });
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setTimedOut(true), FONT_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, []);

  const playfairDone = playfairLoaded || playfairError != null;
  const ibmDone = ibmLoaded || ibmError != null;
  return { ready: (playfairDone && ibmDone) || timedOut };
}
