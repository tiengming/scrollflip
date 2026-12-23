import type { Settings } from '@src/core/settings/schema';
import shadowCss from '@src/styles/shadow.css?inline';
import { render } from 'preact';
import { FabSurface } from './FabSurface';
import type { FabViewState } from './types';

export interface FabHandlers {
  onActivate?: () => void;
  onSecondary?: () => void;
  onHoverChange?: (hovered: boolean) => void;
  onFocusChange?: (focused: boolean) => void;
}

export interface FabHost {
  element: HTMLElement;
  shadow: ShadowRoot;
  setSettings(settings: Settings, scheme: 'light' | 'dark'): void;
  setView(view: FabViewState): void;
  destroy(): void;
}

const EMPTY_VIEW: FabViewState = {
  icon: 'up',
  progress: 0,
  visible: true,
  animating: false,
  zone: 'middle',
  actionLabel: '',
  tooltipText: '',
  ringVisible: false,
  pulseKey: 0,
};

// Mirrors --sf-z-fab. The host needs its own z-index because `position: fixed`
// already establishes a stacking context, which would trap the shadow content.
const FAB_Z_INDEX = 2147483646;

const STRUCTURAL_STYLES: ReadonlyArray<readonly [string, string]> = [
  ['all', 'initial'],
  ['position', 'fixed'],
  ['inset', '0'],
  ['width', '100%'],
  ['height', '100%'],
  ['display', 'block'],
  ['margin', '0'],
  ['padding', '0'],
  ['border', '0'],
  ['background', 'transparent'],
  ['pointer-events', 'none'],
  ['z-index', String(FAB_Z_INDEX)],
];

function applyShadowStyles(doc: Document, shadow: ShadowRoot): void {
  try {
    if (typeof CSSStyleSheet !== 'undefined') {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(shadowCss);
      shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, sheet];
      return;
    }
  } catch {
    // Fall through to a <style> tag when constructable stylesheets are unavailable.
  }

  const style = doc.createElement('style');
  style.dataset.scrollflip = 'true';
  style.textContent = shadowCss;
  shadow.append(style);
}

export function createFabHost(
  doc: Document,
  settings: Settings,
  handlers: FabHandlers = {},
): FabHost {
  const element = doc.createElement('scrollflip-root');
  for (const [property, value] of STRUCTURAL_STYLES) {
    element.style.setProperty(property, value, 'important');
  }
  doc.documentElement.append(element);

  const shadow = element.attachShadow({ mode: 'open' });
  applyShadowStyles(doc, shadow);

  let currentSettings = settings;
  let currentScheme: 'light' | 'dark' = 'light';
  let currentView: FabViewState = { ...EMPTY_VIEW, ringVisible: settings.showProgressRing };
  const currentHandlers = handlers;
  let destroyed = false;

  const draw = (): void => {
    if (destroyed) return;
    render(
      <FabSurface
        settings={currentSettings}
        scheme={currentScheme}
        view={currentView}
        onActivate={() => currentHandlers.onActivate?.()}
        onSecondary={() => currentHandlers.onSecondary?.()}
        onHoverChange={(hovered) => currentHandlers.onHoverChange?.(hovered)}
        onFocusChange={(focused) => currentHandlers.onFocusChange?.(focused)}
      />,
      shadow,
    );
  };

  draw();

  return {
    element,
    shadow,
    setSettings(nextSettings, scheme) {
      currentSettings = nextSettings;
      currentScheme = scheme;
      draw();
    },
    setView(nextView) {
      currentView = nextView;
      draw();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      render(null, shadow);
      element.remove();
    },
  };
}
