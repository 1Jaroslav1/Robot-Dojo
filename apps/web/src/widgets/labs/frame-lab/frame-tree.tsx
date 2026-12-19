"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Group, Object3D } from "three";
import { invalidate } from "@react-three/fiber";
import { TransformControls } from "@react-three/drei";
import { invT, mat4Mul, transformPoint, translationOf } from "@robot-dojo/rd-core/src/kin";
import { ControlGroup, FrameAxes, LabShell, MatrixView, PolyLine, Readouts, Scene3D, Select, Slider, Tex, LAB_COLORS } from "@/shared/lab";
import { useT } from "@/shared/i18n";
import { fmt } from "@/shared/lab/latex";
import { frameLabel, sceneHeight, type FrameModeProps } from "./shared";
import { framesFromParams, treeRelative, treeTransforms } from "./model";

const sub = (name: string) => name.replace(/[^A-Za-z0-9]/g, "").slice(0, 6) || "F";

export function FrameTreeMode({ shell, lab, out, params, variant }: FrameModeProps) {
  const { state: s, patch } = lab;
  const t = useT("frame-lab");
  const names = useMemo(() => framesFromParams(params.frames), [params.frames]);
  const shown = useMemo(() => names.map((n) => frameLabel(t, n)), [names, t]);
  const world = useMemo(() => treeTransforms(names, s.treeXyz, s.treeZyx), [names, s.treeXyz, s.treeZyx]);
  const rel = useMemo(() => treeRelative(names, s.treeXyz, s.treeZyx), [names, s.treeXyz, s.treeZyx]);
  const sel = s.treeSel;
  const A = s.treeA;
  const B = s.treeB;
  const TAB = mat4Mul(invT(world[A]), world[B]);
  const pA = transformPoint(TAB, s.pB);
  const pW = transformPoint(world[B], s.pB);

  useEffect(() => {
    out.emitAll({ p_a_x: pA[0], p_a_y: pA[1], p_a_z: pA[2], t_ab_x: TAB[0][3], t_ab_y: TAB[1][3], t_ab_z: TAB[2][3] });
  });

  const setPose = (key: "treeXyz" | "treeZyx", i: number, v: number) => patch({ [key]: s[key].map((row, k) => (k === sel - 1 ? row.map((x, j) => (j === i ? v : x)) : row)) });

  // TransformControls handle (translate the selected frame in the world, convert back to its parent)
  const handle = useRef<Group>(null);
  const [handleObj, setHandleObj] = useState<Group | null>(null);
  const handleRef = useCallback((g: Group | null) => {
    handle.current = g;
    setHandleObj(g);
  }, []);
  const dragging = useRef(false);
  useEffect(() => {
    if (!handle.current || dragging.current) return;
    const p = translationOf(world[sel]);
    handle.current.position.set(p[0], p[1], p[2]);
    invalidate();
  });
  const onHandleChange = () => {
    if (!handle.current || !dragging.current) return;
    const p = handle.current.position;
    const r = transformPoint(invT(world[sel - 1]), [p.x, p.y, p.z]);
    patch({ treeXyz: s.treeXyz.map((row, k) => (k === sel - 1 ? r.map((v) => Math.round(v * 1000) / 1000) : row)) });
  };

  const opts = shown.map((n, i) => ({ value: String(i), label: n }));
  const controls = (
    <>
      <Select label={t("tree.frameToMove")} value={String(sel)} options={opts.slice(1)} onChange={(v) => patch({ treeSel: Number(v) })} />
      <ControlGroup title={t("tree.poseGroup", { child: shown[sel], parent: shown[sel - 1] })}>
        {(["x", "y", "z"] as const).map((l, i) => (
          <Slider key={l} label={l} value={s.treeXyz[sel - 1][i]} min={-1.5} max={1.5} step={0.01} unit="m" onChange={(v) => setPose("treeXyz", i, v)} />
        ))}
        {([t("tree.yaw"), t("tree.pitch"), t("tree.roll")] as const).map((l, i) => (
          <Slider key={i} label={l} value={s.treeZyx[sel - 1][i]} min={i === 1 ? -90 : -180} max={i === 1 ? 90 : 180} step={1} unit="deg" onChange={(v) => setPose("treeZyx", i, v)} />
        ))}
      </ControlGroup>
      <ControlGroup title={t("tree.express")}>
        <div className="grid grid-cols-2 gap-2">
          <Select label={t("tree.fromB")} value={String(B)} options={opts} onChange={(v) => patch({ treeB: Number(v) })} />
          <Select label={t("tree.inA")} value={String(A)} options={opts} onChange={(v) => patch({ treeA: Number(v) })} />
        </div>
        {(["x", "y", "z"] as const).map((l, i) => (
          <Slider key={l} label={t("tree.pIn", { frame: shown[B], axis: l })} value={s.pB[i]} min={-1} max={1} step={0.01} unit="m" onChange={(v) => patch({ pB: s.pB.map((x, j) => (j === i ? v : x)) })} />
        ))}
      </ControlGroup>
    </>
  );

  const viewport = (
    <>
      <Scene3D height={sceneHeight(variant)} cameraPosition={[1.7, -1.9, 1.5]} target={[0.3, 0.2, 0.4]} gridSection={0.5} zoom={variant === "playground"} axes={false} ariaLabel={t("tree.sceneAria", { chain: shown.join(" → "), frame: shown[sel] })}>
        {world.map((T, i) => (
          <FrameAxes key={i} T={T} size={i === sel ? 0.35 : 0.25} lineWidth={i === sel ? 3.5 : 2} label={shown[i]} opacity={i === 0 ? 0.7 : 1} />
        ))}
        {world.slice(1).map((T, i) => (
          <PolyLine key={i} points={[translationOf(world[i]), translationOf(T)]} color={LAB_COLORS.neutral} dashed />
        ))}
        <PolyLine points={[translationOf(world[A]), pW]} color={LAB_COLORS.target} />
        <mesh position={pW as [number, number, number]}>
          <sphereGeometry args={[0.03, 16, 16]} />
          <meshStandardMaterial color={LAB_COLORS.target} />
        </mesh>
        <group ref={handleRef} />
        {handleObj && (
        <TransformControls
          object={handleObj as Object3D}
          mode="translate"
          size={1.2}
          onMouseDown={() => {
            dragging.current = true;
          }}
          onMouseUp={() => {
            dragging.current = false;
          }}
          onObjectChange={onHandleChange}
        />
        )}
      </Scene3D>
      <p className="text-xs text-muted-foreground">{t("tree.hint", { frame: shown[sel], a: shown[A] })}</p>
    </>
  );

  const readouts = (
    <Readouts
      items={[
        { label: t("tree.pIn", { frame: shown[A], axis: "x" }), value: pA[0], unit: "m" },
        { label: "y", value: pA[1], unit: "m" },
        { label: "z", value: pA[2], unit: "m" },
      ]}
    />
  );

  const a = sub(names[A]);
  const b = sub(names[B]);
  const math = (
    <div className="space-y-3">
      <Tex display>{`{}_{${a}}p = T_{${a}${b}}\\,{}_{${b}}p,\\qquad T_{${a}${b}} = T_{W${a}}^{-1}T_{W${b}},\\qquad T^{-1} = \\begin{bmatrix} C^{\\top} & -C^{\\top}r \\\\ 0 & 1\\end{bmatrix}`}</Tex>
      <div className="flex flex-wrap items-center gap-x-4">
        <MatrixView M={TAB} label={`T_{${a}${b}}`} />
        <Tex>{`\\begin{bmatrix} ${pA.map((v) => fmt(v, 3)).join(" \\\\ ")} \\\\ 1 \\end{bmatrix} = T_{${a}${b}} \\begin{bmatrix} ${s.pB.map((v) => fmt(v, 3)).join(" \\\\ ")} \\\\ 1 \\end{bmatrix}`}</Tex>
      </div>
      <div className="grid gap-x-6 gap-y-1 lg:grid-cols-2">
        {names.slice(1).map((n, k) => (
          <div key={n} className="flex flex-wrap gap-x-3">
            <MatrixView M={rel[k + 1]} label={`T_{${sub(names[k])}${sub(n)}}`} precision={2} />
            <MatrixView M={world[k + 1]} label={`T_{W${sub(n)}}`} precision={2} />
          </div>
        ))}
      </div>
    </div>
  );

  return <LabShell {...shell} controls={controls} viewport={viewport} readouts={readouts} math={math} description={t("tree.description", { chain: shown.join(" → ") })} />;
}
