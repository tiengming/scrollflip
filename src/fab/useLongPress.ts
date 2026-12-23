import { useCallback, useEffect, useRef } from 'preact/hooks';

export interface LongPressOptions {
  onActivate(): void;
  onSecondary(): void;
  delayMs?: number;
}

export interface LongPressHandlers {
  onPointerDown(event: PointerEvent): void;
  onPointerUp(event: PointerEvent): void;
  onPointerLeave(event: PointerEvent): void;
  onPointerCancel(event: PointerEvent): void;
  onClick(event: MouseEvent): void;
}

export function useLongPress({
  onActivate,
  onSecondary,
  delayMs = 500,
}: LongPressOptions): LongPressHandlers {
  const timer = useRef<number | null>(null);
  const suppressClick = useRef(false);

  const clear = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => clear, [clear]);

  const onPointerDown = useCallback(
    (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      suppressClick.current = false;
      clear();
      timer.current = window.setTimeout(() => {
        timer.current = null;
        suppressClick.current = true;
        onSecondary();
      }, delayMs);
    },
    [clear, delayMs, onSecondary],
  );

  const onPointerUp = useCallback(() => clear(), [clear]);
  const onPointerLeave = useCallback(() => clear(), [clear]);
  const onPointerCancel = useCallback(() => clear(), [clear]);

  const onClick = useCallback(
    (event: MouseEvent) => {
      if (suppressClick.current) {
        suppressClick.current = false;
        return;
      }
      if (event.shiftKey) {
        onSecondary();
        return;
      }
      onActivate();
    },
    [onActivate, onSecondary],
  );

  return { onPointerDown, onPointerUp, onPointerLeave, onPointerCancel, onClick };
}
