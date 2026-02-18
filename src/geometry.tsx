import { PresetPosition, SCREEN_HEIGHT, SCREEN_WIDTH, clamp, clampPipSize } from "./util";

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const fitBounds = (bounds: Bounds, viewport?: { width: number; height: number }): Bounds => {
  const vw = viewport?.width || SCREEN_WIDTH;
  const vh = viewport?.height || SCREEN_HEIGHT;
  const width = clamp(bounds.width, 220, vw);
  const height = clamp(bounds.height, 140, vh);
  return {
    x: clamp(bounds.x, 0, vw - width),
    y: clamp(bounds.y, 0, vh - height),
    width,
    height,
  };
};

export const makePipBounds = (
  preset: PresetPosition,
  customX: number,
  customY: number,
  widthFraction: number,
  viewport: { width: number; height: number },
): Bounds => {
  const vw = viewport.width || SCREEN_WIDTH;
  const vh = viewport.height || SCREEN_HEIGHT;
  const width = vw * clampPipSize(widthFraction);
  const height = width * (9 / 16);
  const margin = 24;
  const centerX = (vw - width) / 2;
  const centerY = (vh - height) / 2;

  const positions: Record<PresetPosition, Bounds> = {
    [PresetPosition.TopLeft]: { x: margin, y: margin, width, height },
    [PresetPosition.TopRight]: { x: vw - width - margin, y: margin, width, height },
    [PresetPosition.BottomLeft]: { x: margin, y: vh - height - margin, width, height },
    [PresetPosition.BottomRight]: {
      x: vw - width - margin,
      y: vh - height - margin,
      width,
      height,
    },
    [PresetPosition.Center]: { x: centerX, y: centerY, width, height },
    [PresetPosition.Custom]: {
      x: customX * (vw - width),
      y: customY * (vh - height),
      width,
      height,
    },
  };

  return fitBounds(positions[preset], viewport);
};

export const makeExpandBounds = (fraction: number, viewport?: { width: number; height: number }): Bounds => {
  const vw = viewport?.width || SCREEN_WIDTH;
  const vh = viewport?.height || SCREEN_HEIGHT;
  const width = vw * clamp(fraction, 0.55, 0.95);
  const height = width * (9 / 16);
  return fitBounds({
    x: (vw - width) / 2,
    y: (vh - height) / 2,
    width,
    height,
  }, { width: vw, height: vh });
};
