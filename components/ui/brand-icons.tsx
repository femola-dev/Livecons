/**
 * Interface icons for the one-page studio, behind one adapter.
 *
 * Pack: Central (https://iconists.co/central) in one style only: filled, 2 px stroke, 0 px corner
 * radius with square joins, so every corner is sharp. The solid interface glyphs also keep the
 * chrome visually separate from the library's own icons, which are 1.5 px rounded outlines.
 * A filled set has no outline twin, so "on" states (a saved bookmark) are shown with the accent
 * colour rather than a second glyph.
 *
 * Icons are imported one by one from the per-style package rather than through
 * `@central-icons-react/all`: that package is a single ~58 MB module holding every icon in all
 * 30 styles, and importing its <CentralIcon> would put all of it in the page bundle.
 *
 * Central is licence-gated: installing needs CENTRAL_LICENSE_KEY in the environment.
 * Nothing outside this file imports an icon library, so the style can change here alone.
 */
import type { ComponentType } from "react";
import { IconAirplane } from "@central-icons-react/square-filled-radius-0-stroke-2/IconAirplane";
import { IconAnimationElastic } from "@central-icons-react/square-filled-radius-0-stroke-2/IconAnimationElastic";
import { IconArrowInbox } from "@central-icons-react/square-filled-radius-0-stroke-2/IconArrowInbox";
import { IconArrowLeft } from "@central-icons-react/square-filled-radius-0-stroke-2/IconArrowLeft";
import { IconArrowRight } from "@central-icons-react/square-filled-radius-0-stroke-2/IconArrowRight";
import { IconArrowRotateClockwise } from "@central-icons-react/square-filled-radius-0-stroke-2/IconArrowRotateClockwise";
import { IconArrowRotateCounterClockwise } from "@central-icons-react/square-filled-radius-0-stroke-2/IconArrowRotateCounterClockwise";
import { IconBookmark } from "@central-icons-react/square-filled-radius-0-stroke-2/IconBookmark";
import { IconBuildings } from "@central-icons-react/square-filled-radius-0-stroke-2/IconBuildings";
import { IconCheckCircle2 } from "@central-icons-react/square-filled-radius-0-stroke-2/IconCheckCircle2";
import { IconCheckmark1Small } from "@central-icons-react/square-filled-radius-0-stroke-2/IconCheckmark1Small";
import { IconChevronDownSmall } from "@central-icons-react/square-filled-radius-0-stroke-2/IconChevronDownSmall";
import { IconChevronLeftSmall } from "@central-icons-react/square-filled-radius-0-stroke-2/IconChevronLeftSmall";
import { IconChevronRightSmall } from "@central-icons-react/square-filled-radius-0-stroke-2/IconChevronRightSmall";
import { IconCircleInfo } from "@central-icons-react/square-filled-radius-0-stroke-2/IconCircleInfo";
import { IconCloudySun } from "@central-icons-react/square-filled-radius-0-stroke-2/IconCloudySun";
import { IconCode } from "@central-icons-react/square-filled-radius-0-stroke-2/IconCode";
import { IconColorPalette } from "@central-icons-react/square-filled-radius-0-stroke-2/IconColorPalette";
import { IconCreditCard1 } from "@central-icons-react/square-filled-radius-0-stroke-2/IconCreditCard1";
import { IconCrossSmall } from "@central-icons-react/square-filled-radius-0-stroke-2/IconCrossSmall";
import { IconCursor1 } from "@central-icons-react/square-filled-radius-0-stroke-2/IconCursor1";
import { IconDotGrid3x3 } from "@central-icons-react/square-filled-radius-0-stroke-2/IconDotGrid3x3";
import { IconEyeOpen } from "@central-icons-react/square-filled-radius-0-stroke-2/IconEyeOpen";
import { IconForkKnife } from "@central-icons-react/square-filled-radius-0-stroke-2/IconForkKnife";
import { IconHeadphones } from "@central-icons-react/square-filled-radius-0-stroke-2/IconHeadphones";
import { IconHeartBeat } from "@central-icons-react/square-filled-radius-0-stroke-2/IconHeartBeat";
import { IconImac } from "@central-icons-react/square-filled-radius-0-stroke-2/IconImac";
import { IconImport } from "@central-icons-react/square-filled-radius-0-stroke-2/IconImport";
import { IconKeyframe } from "@central-icons-react/square-filled-radius-0-stroke-2/IconKeyframe";
import { IconLayoutGrid1 } from "@central-icons-react/square-filled-radius-0-stroke-2/IconLayoutGrid1";
import { IconMagnifyingGlass } from "@central-icons-react/square-filled-radius-0-stroke-2/IconMagnifyingGlass";
import { IconMagnifyingGlass2 } from "@central-icons-react/square-filled-radius-0-stroke-2/IconMagnifyingGlass2";
import { IconMoon } from "@central-icons-react/square-filled-radius-0-stroke-2/IconMoon";
import { IconPause } from "@central-icons-react/square-filled-radius-0-stroke-2/IconPause";
import { IconPlay } from "@central-icons-react/square-filled-radius-0-stroke-2/IconPlay";
import { IconSettingsSliderHor } from "@central-icons-react/square-filled-radius-0-stroke-2/IconSettingsSliderHor";
import { IconSettingsSliderThree } from "@central-icons-react/square-filled-radius-0-stroke-2/IconSettingsSliderThree";
import { IconShapesPlusXSquareCircle } from "@central-icons-react/square-filled-radius-0-stroke-2/IconShapesPlusXSquareCircle";
import { IconShoppingBag1 } from "@central-icons-react/square-filled-radius-0-stroke-2/IconShoppingBag1";
import { IconSidebarSimpleLeftWide } from "@central-icons-react/square-filled-radius-0-stroke-2/IconSidebarSimpleLeftWide";
import { IconSidebarSimpleRightWide } from "@central-icons-react/square-filled-radius-0-stroke-2/IconSidebarSimpleRightWide";
import { IconSparklesTwo } from "@central-icons-react/square-filled-radius-0-stroke-2/IconSparklesTwo";
import { IconSquareBehindSquare1 } from "@central-icons-react/square-filled-radius-0-stroke-2/IconSquareBehindSquare1";
import { IconStar } from "@central-icons-react/square-filled-radius-0-stroke-2/IconStar";
import { IconSun } from "@central-icons-react/square-filled-radius-0-stroke-2/IconSun";
import { IconTrophy } from "@central-icons-react/square-filled-radius-0-stroke-2/IconTrophy";
import { IconWarningSign } from "@central-icons-react/square-filled-radius-0-stroke-2/IconWarningSign";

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
  history: IconArrowRotateCounterClockwise,
  bookmark: IconBookmark,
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
