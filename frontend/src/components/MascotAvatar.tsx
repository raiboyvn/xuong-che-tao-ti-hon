import React from 'react';
import Svg, { Circle, Path, Polygon, Rect, Line, G } from 'react-native-svg';
import { MascotExpression, MascotStyle } from '../types/game';

interface Props {
  styleConfig: MascotStyle;
  expression?: MascotExpression;
  size?: number;
}

export const MascotAvatar: React.FC<Props> = ({
  styleConfig,
  expression = 'happy',
  size = 72,
}) => {
  const { color, hat } = styleConfig;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Hat layer */}
      {hat === 'antenna' && (
        <G>
          <Line x1="50" y1="22" x2="50" y2="8" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
          <Circle cx="50" cy="8" r="6" fill="#FFD93D" stroke="#334155" strokeWidth="2.5" />
        </G>
      )}
      {hat === 'propeller' && (
        <G>
          <Path d="M26 32 Q50 10 74 32 Z" fill="#FF5D8F" stroke="#334155" strokeWidth="3" />
          <Line x1="50" y1="18" x2="50" y2="10" stroke="#334155" strokeWidth="3" />
          <Rect x="32" y="7" width="36" height="6" rx="3" fill="#FFD93D" stroke="#334155" strokeWidth="2" />
        </G>
      )}
      {hat === 'crown' && (
        <Polygon
          points="28,30 34,10 50,21 66,10 72,30"
          fill="#FFD93D"
          stroke="#B45309"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      )}
      {hat === 'wizard' && (
        <G>
          <Polygon
            points="22,32 50,4 78,32"
            fill="#6D28D9"
            stroke="#312E81"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <Rect x="18" y="28" width="64" height="8" rx="4" fill="#7C3AED" stroke="#312E81" strokeWidth="2.5" />
          <Circle cx="50" cy="19" r="3.5" fill="#FDE047" />
        </G>
      )}

      {/* Main body */}
      <Circle cx="50" cy="58" r="34" fill={color} stroke="#1E293B" strokeWidth="4" />
      {/* Glossy highlight */}
      <Circle cx="36" cy="44" r="7" fill="rgba(255,255,255,0.35)" />

      {/* Cheeks */}
      <Circle cx="30" cy="64" r="5" fill="#FF8FA3" opacity="0.7" />
      <Circle cx="70" cy="64" r="5" fill="#FF8FA3" opacity="0.7" />

      {/* Eyes */}
      {expression === 'celebrate' ? (
        <G>
          <Path d="M32 54 Q38 46 44 54" fill="none" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
          <Path d="M56 54 Q62 46 68 54" fill="none" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
        </G>
      ) : (
        <G>
          <Circle cx="38" cy="54" r="5.5" fill="#1E293B" />
          <Circle cx="62" cy="54" r="5.5" fill="#1E293B" />
          <Circle cx="36.5" cy="52" r="2" fill="#FFFFFF" />
          <Circle cx="60.5" cy="52" r="2" fill="#FFFFFF" />
        </G>
      )}

      {/* Mouth */}
      {expression === 'happy' && (
        <Path d="M40 66 Q50 76 60 66" fill="none" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
      )}
      {expression === 'celebrate' && (
        <Path d="M38 64 Q50 80 62 64 Z" fill="#FF5D73" stroke="#1E293B" strokeWidth="3" />
      )}
      {expression === 'curious' && (
        <Circle cx="50" cy="69" r="4.5" fill="#1E293B" />
      )}
      {expression === 'encourage' && (
        <Path d="M42 69 Q50 73 58 69" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
      )}
    </Svg>
  );
};
