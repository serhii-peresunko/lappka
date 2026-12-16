import Svg, { Circle, Path } from 'react-native-svg';

/** Abstract line drawings of a dog's and a cat's face, for the choice chips. */
export function PetIcon({ type, color, size = 24 }: { type: 'dog' | 'cat'; color: string; size?: number }) {
  const line = { fill: 'none', stroke: color, strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {type === 'dog' ? (
        <>
          <Path d="M8 6.5C6.6 5.6 4.2 6.1 3.7 9c-.4 2.4.5 4.4 2.1 5.2" {...line} />
          <Path d="M16 6.5c1.4-.9 3.8-.4 4.3 2.5.4 2.4-.5 4.4-2.1 5.2" {...line} />
          <Path d="M8 6.5c1-.7 2.4-1 4-1s3 .3 4 1V15c0 2.5-1.8 4.5-4 4.5S8 17.5 8 15V6.5Z" {...line} />
          <Circle cx={10.2} cy={11} r={0.6} fill={color} stroke={color} strokeWidth={0.8} />
          <Circle cx={13.8} cy={11} r={0.6} fill={color} stroke={color} strokeWidth={0.8} />
          <Path d="M11 14.3h2M12 14.3v1.6" {...line} />
        </>
      ) : (
        <>
          <Path d="M5 4.5 8.6 8h6.8L19 4.5V13a7 7 0 0 1-14 0V4.5Z" {...line} />
          <Circle cx={9.6} cy={12} r={0.6} fill={color} stroke={color} strokeWidth={0.8} />
          <Circle cx={14.4} cy={12} r={0.6} fill={color} stroke={color} strokeWidth={0.8} />
          <Path d="M11 14.8l1 1 1-1" {...line} />
          <Path d="M2.5 13.5H5M19 13.5h2.5" {...line} />
        </>
      )}
    </Svg>
  );
}

/** Line drawings of the male and female signs. */
export function SexIcon({ sex, color, size = 24 }: { sex: 'male' | 'female'; color: string; size?: number }) {
  const line = { fill: 'none', stroke: color, strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {sex === 'male' ? (
        <>
          <Circle cx={10} cy={14} r={5} {...line} />
          <Path d="M13.6 10.4 20 4M15 4h5v5" {...line} />
        </>
      ) : (
        <>
          <Circle cx={12} cy={9} r={5} {...line} />
          <Path d="M12 14v7M9 18h6" {...line} />
        </>
      )}
    </Svg>
  );
}
