import { buildGradeDonutSvg } from '@grnyte/shared/map/markers/donut';
import { CROWDED_DOT_SIZE, MARKER_OUTLINE_WIDTH, MARKER_SIZE, type MapTheme, PARKING_CORNER_RADIUS, PARKING_GLYPH, SELECTED_RING_WIDTH, SELECTED_SCALE } from '@grnyte/shared/map/markers/look';
import { ImageFormat, matchFont, PaintStyle, Skia, StrokeCap, StrokeJoin } from '@shopify/react-native-skia';

import type { Shape } from './shapes';

const SCALE = 3;

export type MarkerImages = Record<string, { source: { uri: string; scale: number; width: number; height: number } }>;

function raster(size: number, draw: (canvas: ReturnType<NonNullable<ReturnType<typeof Skia.Surface.Make>>['getCanvas']>) => void) {
  const surface = Skia.Surface.Make(size * SCALE, size * SCALE);
  if (!surface) throw new Error('no Skia surface');
  const canvas = surface.getCanvas();
  canvas.scale(SCALE, SCALE);
  draw(canvas);
  surface.flush();
  const png = surface.makeImageSnapshot().encodeToBase64(ImageFormat.PNG);
  return { source: { uri: `data:image/png;base64,${png}`, scale: SCALE, width: size, height: size } };
}

type Canvas = Parameters<Parameters<typeof raster>[1]>[0];

function drawCentred(canvas: Canvas, text: string, size: number, color: string) {
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color(color));
  const font = matchFont({ fontFamily: 'Helvetica', fontSize: 11, fontWeight: 'bold', fontStyle: 'normal' });
  const box = font.measureText(text);
  canvas.drawText(text, size / 2 - box.x - box.width / 2, size / 2 - box.y - box.height / 2, paint, font);
}

const plate = (inner: number, radius: number, fill: string, outline: string, theme: MapTheme, glyph?: string | typeof PARKING_GLYPH) => {
  const inset = theme.outlineWidth;
  const size = inner + 2 * MARKER_OUTLINE_WIDTH;
  const square = (edge: number, side: number, r: number) => Skia.RRectXY(Skia.XYWHRect(edge, edge, side, side), r, r);
  return raster(size, (canvas) => {
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color(outline));
    canvas.drawRRect(square(0, size, radius + MARKER_OUTLINE_WIDTH), paint);
    paint.setColor(Skia.Color(fill));
    canvas.drawRRect(square(inset, size - 2 * inset, radius + MARKER_OUTLINE_WIDTH - inset), paint);
    if (typeof glyph === 'string') return drawCentred(canvas, glyph, size, theme.blockText);
    const path = glyph && Skia.Path.MakeFromSVGString(glyph.path);
    if (!path) return;
    canvas.translate(MARKER_OUTLINE_WIDTH, MARKER_OUTLINE_WIDTH);
    canvas.scale(inner / 24, inner / 24);
    paint.setColor(Skia.Color(theme.markerText));
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(glyph.strokeWidth);
    paint.setStrokeCap(StrokeCap.Round);
    paint.setStrokeJoin(StrokeJoin.Round);
    canvas.drawPath(path, paint);
  });
};

/** The selection ring behind a parking marker: the same rounded square, grown on every side. */
const parkingRing = (color: string) => {
  const size = Math.round(MARKER_SIZE.parking * SELECTED_SCALE) + 2 * SELECTED_RING_WIDTH;
  const radius = PARKING_CORNER_RADIUS * SELECTED_SCALE + SELECTED_RING_WIDTH;
  return raster(size, (canvas) => {
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color(color));
    canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(0, 0, size, size), radius, radius), paint);
  });
};

/** `svgText` draws the donut's own <text>; without it the count is left to the caller. */
function donut(shape: Shape, theme: MapTheme, svgText: boolean) {
  const inner = MARKER_SIZE[shape.kind];
  const size = inner + 2 * MARKER_OUTLINE_WIDTH;
  const xml = buildGradeDonutSvg(shape.grades, shape.count, inner);
  const fontMgr = Skia.FontMgr.System();
  const svg = Skia.SVG.MakeFromString(svgText ? xml : xml.replace(/<text[^]*<\/text>/, ''), fontMgr as never);
  if (!svg) throw new Error('Skia refused the donut SVG');
  return raster(size, (canvas) => {
    if (theme.donutOutline != null) {
      const paint = Skia.Paint();
      paint.setAntiAlias(true);
      paint.setColor(Skia.Color(theme.donutOutline));
      canvas.drawCircle(size / 2, size / 2, size / 2, paint);
    }
    canvas.save();
    canvas.translate(MARKER_OUTLINE_WIDTH, MARKER_OUTLINE_WIDTH);
    canvas.drawSvg(svg, inner, inner);
    canvas.restore();
    if (!svgText) drawCentred(canvas, String(shape.count), size, '#1f2937');
  });
}

export function buildImages(shapes: Shape[], theme: MapTheme, svgText: boolean, primary: string): MarkerImages {
  const images: MarkerImages = {
    dot: plate(CROWDED_DOT_SIZE, CROWDED_DOT_SIZE / 2, theme.block, theme.markerOutline, theme),
    parking: plate(MARKER_SIZE.parking, PARKING_CORNER_RADIUS, theme.parking, theme.parkingOutline, theme, PARKING_GLYPH),
    'parking-ring': parkingRing(primary),
  };
  for (const shape of shapes) {
    if (shape.kind === 'area' || shape.kind === 'sector') images[shape.image] = donut(shape, theme, svgText);
    if (shape.kind === 'block') images[shape.image] ??= plate(MARKER_SIZE.block, MARKER_SIZE.block / 2, theme.block, theme.markerOutline, theme, shape.text);
  }
  return images;
}
