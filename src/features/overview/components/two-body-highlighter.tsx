'use client';

import Body, { type ExtendedBodyPart } from 'react-muscle-highlighter';

interface Props {
  data: ReadonlyArray<ExtendedBodyPart>;
  side: 'front' | 'back';
  gender: 'male' | 'female';
  colors?: string[];
  onBodyPartPress?: (b: ExtendedBodyPart, side?: 'left' | 'right') => void;
}

export default function TwoBodyHighlighter({
  data,
  side,
  gender,
  colors = ['#1e3a8a', '#3b82f6', '#60a5fa'],
  onBodyPartPress
}: Props) {
  return (
    <Body
      data={data}
      side={side}
      gender={gender}
      colors={colors}
      onBodyPartPress={onBodyPartPress}
      border='none'
      defaultFill='#181824'
      defaultStroke='#2c2d3c'
      defaultStrokeWidth={1}
      scale={1.2}
    />
  );
}
