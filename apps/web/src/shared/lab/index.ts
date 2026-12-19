/**
 * Shared lab kit. See README.md in this folder for the API and conventions.
 * Client-only pieces (hooks, components) are marked "use client" in their own files.
 */
export type { LabProps, LabDefinition, WidgetId } from "./contract";

// pure helpers
export { mergeState, coerceLike, diffState, encodeLabState, decodeLabState, readLabParam, stateFromUrl, withLabParam, LAB_URL_PARAM } from "./url-state";
export { toCsv, rowsToCsv, type CsvColumn } from "./csv";
export { SeriesBuffer } from "./series-buffer";
export { FixedStepper } from "./fixed-step";
export { OutputEmitter } from "./output-emitter";
export { fmt, fmtPlain, fmtLocale, matrixToLatex, matrixToText, DEG, RAD } from "./latex";
export { viridis } from "./colormap";

// hooks
export { useLabState, type LabStateApi, type UseLabStateOptions } from "./use-lab-state";
export { useFixedStepLoop, useThrottledRender, useSampled, type FixedStepLoop, type FixedStepLoopOptions } from "./loop";
export { useLabOutputs } from "./use-outputs";
export { useFmt } from "./format";
export { useLabTheme, AXIS_COLORS, SERIES_COLORS, LAB_COLORS, type LabTheme } from "./theme";

// UI
export { LabShell, type LabShellProps, type LabShellCommon, type LabMode } from "./ui/lab-shell";
export { useCsvSource, useLabShell } from "./ui/lab-shell-context";
export { Slider, Select, Toggle, NumberField, LabButton, Readouts, ControlGroup, Callout, type ReadoutItem, type SliderProps, type SelectOption } from "./ui/controls";
export { MatrixView, Tex } from "./ui/matrix-view";
export { Plot, type PlotProps } from "./ui/plot";
export { Heatmap, type HeatmapProps } from "./ui/heatmap";

// 3D
export { Scene3D, type Scene3DProps } from "./three/scene3d";
export { FrameAxes, Arrow, setArrow, type FrameAxesProps } from "./three/frame-axes";
export { Trail, PolyLine, PointCloud } from "./three/objects";
export { usePlaneDrag } from "./three/drag";
export { Label3D, type Label3DProps } from "./three/label";
export { toMatrix4, poseMatrix, toQuaternion, rows3, flat3 } from "./three/convert";
