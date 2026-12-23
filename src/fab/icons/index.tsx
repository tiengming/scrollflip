import type { IconDirection } from '@src/core/scroll/zone';
import type { ThemeId } from '@src/core/theme/themes';
import type { JSX } from 'preact';
import { AuroraDown, AuroraUp } from './aurora';
import { EmberDown, EmberUp } from './ember';
import { InkDown, InkUp } from './ink';
import { MintDown, MintUp } from './mint';
import { NeonDown, NeonUp } from './neon';
import { PaperDown, PaperUp } from './paper';

type IconComponent = () => JSX.Element;

const ICONS: Record<ThemeId, Record<IconDirection, IconComponent>> = {
  aurora: { up: AuroraUp, down: AuroraDown },
  ink: { up: InkUp, down: InkDown },
  ember: { up: EmberUp, down: EmberDown },
  mint: { up: MintUp, down: MintDown },
  neon: { up: NeonUp, down: NeonDown },
  paper: { up: PaperUp, down: PaperDown },
};

export interface ThemeIconProps {
  theme: ThemeId;
  direction: IconDirection;
}

export function ThemeIcon({ theme, direction }: ThemeIconProps) {
  const Icon = ICONS[theme][direction];
  return <Icon />;
}
