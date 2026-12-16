import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { useColors } from '@/lib/theme';

/** The app's background: the plain colour with a pale round glow at the top and one at the bottom. Goes first in a screen. */
export function Backdrop() {
  const c = useColors();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }]}>
      <Svg width="100%" height="100%">
        <Defs>
          {c.glow.map((color, index) => (
            <RadialGradient key={color} id={`glow-${index}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={color} stopOpacity={0.1} />
              <Stop offset="0.5" stopColor={color} stopOpacity={0.05} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {/* Centred on the edges, so only the near half of each shows. */}
        <Ellipse cx="80%" cy="0%" rx="100%" ry="38%" fill="url(#glow-0)" />
        <Ellipse cx="20%" cy="100%" rx="100%" ry="38%" fill="url(#glow-1)" />
      </Svg>
    </View>
  );
}
