/**
 * Interface icons for the one-page studio, behind one adapter.
 *
 * Pack: Central (https://iconists.co/central), round · radius 2 · stroke 1.5, which matches the
 * 1.5 px rounded strokes of the Livecons icons themselves. Outlined is the default; the filled
 * package supplies "on" states (a saved bookmark).
 *
 * Icons are imported one by one from the per-style packages rather than through
 * `@central-icons-react/all`: that package is a single ~58 MB module holding every icon in all
 * 30 styles, and importing its <CentralIcon> would put all of it in the page bundle.
 *
 * Central is licence-gated: installing needs CENTRAL_LICENSE_KEY in the environment.
 * Nothing outside this file imports an icon library, so the pack or style can change here alone.
 */
import type { ComponentType } from "react";
import { IconAirplane } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconAirplane";
import { IconAnimationElastic } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconAnimationElastic";
import { IconArrowInbox } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowInbox";
import { IconArrowLeft } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowLeft";
import { IconArrowRight } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowRight";
import { IconArrowRotateClockwise } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowRotateClockwise";
import { IconArrowRotateCounterClockwise } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowRotateCounterClockwise";
import { IconBookmark } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconBookmark";
import { IconBuildings } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconBuildings";
import { IconCheckCircle2 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCheckCircle2";
import { IconCheckmark1Small } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCheckmark1Small";
import { IconChevronDownSmall } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconChevronDownSmall";
import { IconChevronLeftSmall } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconChevronLeftSmall";
import { IconChevronRightSmall } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconChevronRightSmall";
import { IconCircleInfo } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCircleInfo";
import { IconCloudySun } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCloudySun";
import { IconCode } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCode";
import { IconColorPalette } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconColorPalette";
import { IconCreditCard1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCreditCard1";
import { IconCrossSmall } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCrossSmall";
import { IconCursor1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCursor1";
import { IconDotGrid3x3 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconDotGrid3x3";
import { IconEyeOpen } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconEyeOpen";
import { IconForkKnife } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconForkKnife";
import { IconHeadphones } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconHeadphones";
import { IconHeartBeat } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconHeartBeat";
import { IconImac } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconImac";
import { IconImport } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconImport";
import { IconKeyframe } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconKeyframe";
import { IconLayoutGrid1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconLayoutGrid1";
import { IconMagnifyingGlass } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconMagnifyingGlass";
import { IconMagnifyingGlass2 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconMagnifyingGlass2";
import { IconMoon } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconMoon";
import { IconPause } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconPause";
import { IconPlay } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconPlay";
import { IconSettingsSliderHor } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSettingsSliderHor";
import { IconSettingsSliderThree } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSettingsSliderThree";
import { IconShapesPlusXSquareCircle } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconShapesPlusXSquareCircle";
import { IconShoppingBag1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconShoppingBag1";
import { IconSidebarSimpleLeftWide } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSidebarSimpleLeftWide";
import { IconSidebarSimpleRightWide } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSidebarSimpleRightWide";
import { IconSparklesTwo } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSparklesTwo";
import { IconSquareBehindSquare1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSquareBehindSquare1";
import { IconStar } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconStar";
import { IconSun } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSun";
import { IconTrophy } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconTrophy";
import { IconWarningSign } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconWarningSign";
import { IconBookmark as IconBookmarkFilled } from "@central-icons-react/round-filled-radius-2-stroke-1.5/IconBookmark";

export type IconProps = { size?: number | string; className?: string };
export type IconType = ComponentType<IconProps>;

export const Icon = {
  // Navigation and chrome
  logo: IconSparklesTwo,
  library: IconLayoutGrid1,
  studio: IconKeyframe,
  review: IconEyeOpen,
  importIcons: IconImport,
  search: IconMagnifyingGlass,
  noResults: IconMagnifyingGlass2,
  settings: IconSettingsSliderHor,
  sun: IconSun,
  moon: IconMoon,
  close: IconCrossSmall,
  back: IconArrowLeft,
  forward: IconArrowRight,
  chevronDown: IconChevronDownSmall,
  chevronLeft: IconChevronLeftSmall,
  chevronRight: IconChevronRightSmall,
  railToggle: IconSidebarSimpleLeftWide,
  inspectorToggle: IconSidebarSimpleRightWide,
  // Actions
  copy: IconSquareBehindSquare1,
  check: IconCheckmark1Small,
  approve: IconCheckCircle2,
  download: IconArrowInbox,
  play: IconPlay,
  pause: IconPause,
  replay: IconArrowRotateClockwise,
  reset: IconArrowRotateCounterClockwise,
  bookmark: IconBookmark,
  bookmarkFilled: IconBookmarkFilled,
  tune: IconSettingsSliderThree,
  // Inspector modules and states
  appearance: IconColorPalette,
  motion: IconAnimationElastic,
  code: IconCode,
  gridCompact: IconDotGrid3x3,
  shapes: IconShapesPlusXSquareCircle,
  cursor: IconCursor1,
  info: IconCircleInfo,
  warning: IconWarningSign,
} satisfies Record<string, IconType>;

/** Category glyphs for the library rail. Unknown categories fall back to `Icon.shapes`. */
export const CATEGORY_ICON: Record<string, IconType> = {
  Interface: IconCursor1,
  Devices: IconImac,
  Brand: IconStar,
  Finance: IconCreditCard1,
  Food: IconForkKnife,
  Music: IconHeadphones,
  Travel: IconAirplane,
  Ecommerce: IconShoppingBag1,
  Health: IconHeartBeat,
  "Real Estate": IconBuildings,
  Weather: IconCloudySun,
  Sport: IconTrophy,
};
