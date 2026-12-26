import { CONTENT_WIDTH, LOGO_SIDE, type Layout } from './place'
import { pushed, type Knocks } from './rock/knocks'
import type { Way } from './rock/pull'
import { front, GAP, sunk, wake, WAVE } from './timeline'

// How wide the soft edge of the wave's front is, in units of the ground.
const EDGE = 0.18

/** The welcome page's background as one shader: the contour rings of a hill under the logo, on two slow waves. */
export const RINGS = `
uniform float2 summit;
uniform float2 fade;
uniform float unit;
uniform float2 drift;
uniform float2 flow;
uniform float4 fronts;
uniform float4 wakes;
layout(color) uniform half4 low;
layout(color) uniform half4 high;
layout(color) uniform half4 bright;

const float GAP = ${GAP};
const float EDGE = ${EDGE};

float4 over(float3 color, float alpha, float4 under) {
  return float4(color * alpha, alpha) + under * (1.0 - alpha);
}

half4 main(float2 xy) {
  // The rings thin out evenly from the logo's upper edge to the fade's end. Below it a pixel skips the rest.
  float gone = clamp((xy.y - fade.x) / max(fade.y - fade.x, 1.0), 0.0, 1.0);
  if (gone >= 1.0) {
    return half4(0.0);
  }
  float2 p = (xy - summit) / unit;
  float a = (p.x + 0.5) * 5.1 + (p.y + 0.74) * 1.3 + drift.x;
  float b = (p.y + 0.74) * 3.4 - (p.x + 0.5) * 2.1 - drift.y;
  float peak = 2.6 * exp(-3.2 * dot(p, p));
  float h = 0.28 * sin(a) + 0.3 * cos(b) + peak;
  // The ground's slope: each wave's height times its factors of p, and the peak's own.
  float2 slope = float2(0.28 * 5.1 * cos(a) + 0.3 * 2.1 * sin(b), 0.28 * 1.3 * cos(a) - 0.3 * 3.4 * sin(b));
  slope -= 2.0 * 3.2 * peak * p;
  float base = -0.6 - flow.x;
  float n = floor((h - base) / GAP + 0.5);
  float level = base + n * GAP;
  // The distance to the ring in dp, so that a ring is as wide on a steep slope as on a flat one.
  float away = abs(h - level) * unit / max(length(slope), 0.0001);
  // Every fifth ring is heavier: 2.1 dp wide where the others are 1.1, and a tenth more opaque.
  float heavy = 1.0 - step(0.5, mod(n + flow.y, 5.0));
  float halfWidth = mix(0.55, 1.05, heavy);
  float line = 1.0 - smoothstep(halfWidth - 0.5, halfWidth + 0.5, away);
  float k = clamp((level + 0.6) / 3.4, 0.0, 1.0);
  float top = 1.0 - smoothstep(2.6, 2.8, level);
  float ring = (0.16 + 0.5 * k + 0.1 * heavy) * line * top;
  // Rings show where the front of the landing's wave has passed. The other three waves are knocks.
  float far = length(p);
  float passed = 1.0 - smoothstep(fronts.x - EDGE, fronts.x, far);
  // Behind each front the rings are drawn once more, 2 dp wide and bright: strongest 0.1 units behind it, gone at 0.38.
  float4 outward = float4(far);
  float4 bands = smoothstep(fronts - 0.38, fronts - 0.1, outward) * (1.0 - smoothstep(fronts - 0.1, fronts, outward));
  float4 glints = wakes * bands;
  float glint = max(max(glints.x, glints.y), max(glints.z, glints.w)) * top * (1.0 - smoothstep(0.5, 1.5, away));
  float4 drawn = over(bright.rgb, glint, over(mix(low.rgb, high.rgb, k), ring * passed, float4(0.0)));
  return half4(drawn * (1.0 - gone));
}
`

/** What a person has done to the rock: the knocks, and how far it stands from its place. */
export type Touch = { knocks: Knocks; rock: Way }

type Page = Layout & { scroll: number; size: number; window: { height: number; width: number } }

/** The shader's uniforms at a time, for the page as it stands on the screen. Every number is wrapped, so none loses precision. */
export function ringUniforms(
  time: number,
  page: Page,
  colors: { bright: number[]; high: number[]; low: number[] },
  { knocks, rock }: Touch,
) {
  'worklet'
  const moved = sunk(time) + pushed(knocks, time)
  const turns = Math.floor(moved / GAP)
  // As wide as the page's content, and smaller by as much as the logo is: the hill's top then stays under the logo.
  const unit = (Math.min(page.window.width, CONTENT_WIDTH) * page.size) / LOGO_SIDE
  const top = page.logoTop - page.scroll
  const summit = [page.logoLeft + page.size / 2 + rock.x, top + page.size / 2 + rock.y]
  // The rings end at the block, or 2.2 logo heights below the logo where that comes first.
  const end = Math.min(page.blockTop - page.scroll, top + 3.2 * page.size)
  // The front ends where it has passed the farthest point above that end, so no ring is left to appear after the wave.
  const widest = Math.max(summit[0], page.window.width - summit[0])
  const tallest = Math.max(summit[1], Math.min(end, page.window.height) - summit[1])
  const reach = Math.max(1.23, Math.hypot(widest, tallest) / unit + EDGE)
  // Seconds since each wave left: the landing's, then up to three knocks'. One that never left is long over.
  const waves = [0, 1, 2].map((index) => time - (knocks.at[index] ?? -Infinity))
  const since = [time - WAVE, ...waves]
  return {
    bright: colors.bright,
    drift: [(time * 0.35) % (2 * Math.PI), (time * 0.27) % (2 * Math.PI)],
    fade: [top, end],
    // How far the levels have sunk within one ring distance, and how many rings have passed, counted in fives.
    flow: [moved - turns * GAP, ((turns % 5) + 5) % 5],
    fronts: since.map((seconds) => front(seconds, reach)),
    high: colors.high,
    low: colors.low,
    summit,
    unit,
    wakes: since.map((seconds) => wake(seconds)),
  }
}
