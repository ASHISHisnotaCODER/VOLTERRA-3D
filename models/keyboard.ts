export const spaceTogglesPause = (
  e: Pick<KeyboardEvent, 'code' | 'repeat'>,
) => e.code === 'Space' && !e.repeat;
