import Svg, { Circle, Path } from 'react-native-svg';

import type { EventKind } from '@/providers/session';

/** Outline icons on a 24×24 board, drawn in the same line as the menu's. */
const PATHS = {
  // The bell and its clapper, then the top cap.
  bell: 'M15 19a3 3 0 0 1-6 0M12.721 5.003 11.255 5C7.911 4.992 5.008 7.709 4.985 11v3.79c0 .79-.1 1.561-.531 2.218l-.287.438c-.437.664.033 1.554.818 1.554h14.03c.785 0 1.254-.89.818-1.554l-.287-.438c-.43-.657-.531-1.429-.531-2.219V11.001C18.975 7.709 16.065 5.011 12.721 5.003ZM12 2a2 2 0 0 1 2 2v1h-4V4a2 2 0 0 1 2-2Z',
  plus: 'M12 5v14M5 12h14',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  vet: 'M9 4h6v5h5v6h-5v5H9v-5H4V9h5Z',
  vaccine: 'm18 2 4 4M17 7l3-3M19 9 8.7 19.3a2.4 2.4 0 0 1-3.4 0l-.6-.6a2.4 2.4 0 0 1 0-3.4L15 5M9 11l4 4M5 19l-3 3M14 4l6 6',
  medication: 'm10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7ZM8.5 8.5l7 7',
  other: 'M5 12h.01M12 12h.01M19 12h.01',
} as const;

export type IconName = keyof typeof PATHS | 'grooming' | 'training' | 'more';

/** The icon an event type is shown with. */
export const kindIcon = (kind: EventKind): IconName => kind;

export function Icon({ name, color, size = 24, stroke }: { name: IconName; color: string; size?: number; stroke?: number }) {
  // `stroke` is the line's width in points on screen; the drawing itself is 30 units across.
  const line = { stroke: color, strokeWidth: stroke ? (stroke * 30) / size : 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg width={size} height={size} viewBox="-3 -3 30 30" fill="none">
      {name === 'more' ? (
        <>
          {[2.5, 12, 21.5].map((x) => (
            <Circle key={x} cx={x} cy={12} r={1.8} fill={color} stroke={color} strokeWidth={1} />
          ))}
        </>
      ) : name === 'grooming' ? (
        <>
          <Circle cx={6} cy={6} r={2.6} {...line} />
          <Circle cx={6} cy={18} r={2.6} {...line} />
          <Path d="M8.2 7.4 20 17M8.2 16.6 20 7" {...line} />
        </>
      ) : name === 'training' ? (
        <>
          <Circle cx={12} cy={12} r={9} {...line} />
          <Circle cx={12} cy={12} r={4.5} {...line} />
        </>
      ) : (
        <Path d={PATHS[name]} {...line} />
      )}
    </Svg>
  );
}
