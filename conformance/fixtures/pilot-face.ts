export const usedFaceRadius = (element: Element, pseudo?: string): number => {
  const value = getComputedStyle(element, pseudo).borderStartStartRadius;
  const probe = element.ownerDocument.createElement("span");
  probe.style.position = "absolute";
  probe.style.insetInlineStart = "0";
  probe.style.inlineSize = value;
  element.append(probe);
  const radius = probe.getBoundingClientRect().width;
  probe.remove();
  return radius;
};

const linear = (channel: number): number => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

export const luminance = (pixel: Uint8ClampedArray | Uint8Array): number =>
  0.2126 * linear(pixel[0] ?? 0) +
  0.7152 * linear(pixel[1] ?? 0) +
  0.0722 * linear(pixel[2] ?? 0);

export const ratio = (first: number, second: number): number =>
  (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);

export const measureFaceContrast = (face: Element) => {
  const canvas = face.ownerDocument.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context === null) {
    throw new TypeError("Missing color measurement canvas.");
  }
  const draw = (color: string): number => {
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    return luminance(context.getImageData(0, 0, 1, 1).data);
  };

  const pageColor = getComputedStyle(face.ownerDocument.body).backgroundColor;
  const page = draw(pageColor);
  const style = getComputedStyle(face);
  draw(style.backgroundColor);
  const state = getComputedStyle(face, "::before");
  context.globalAlpha = Number(state.opacity);
  const background = draw(state.backgroundColor);
  context.globalAlpha = 1;
  const foreground = draw(style.color);
  draw(pageColor);
  const ring = draw(getComputedStyle(face, "::after").borderTopColor);
  return { content: ratio(background, foreground), focus: ratio(page, ring) };
};
