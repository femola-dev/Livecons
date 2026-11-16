import assert from "node:assert/strict";
import ts from "typescript";
import { getAllIcons } from "../../lib/db";
import { loadIconMotion } from "../../lib/motion/store";
import { generateSpecComponent } from "../../lib/codegen/spec";
import { generateStaticSvg } from "../../lib/codegen/svg";

// Regression coverage for the actual mixed fill/stroke asset that exposed preview/export drift.
const icon = getAllIcons().find((item) => item.name === "Airbnb")!;
assert.ok(icon?.variants.Lined && icon.variants.Filled, "Airbnb fixture has both styles");
const motion = loadIconMotion(icon.id);
for (const variant of ["Lined", "Filled"] as const) {
  const spec = motion[variant]!;
  assert.ok(spec, `Motion exists for ${variant}`);
  const code = generateSpecComponent(icon, variant, spec, {
    size: 48, color: "#741de2", strokeWidth: variant === "Lined" ? 3 : undefined,
  });
  assert.match(code, /size = 48/);
  assert.match(code, /style=\{\{ color: "#741de2" \}\}/);
  assert.match(code, variant === "Lined" ? /strokeWidth=\{strokeWidth\}/ : /strokeWidth=\{1.5\}/);
  assert.equal(ts.transpileModule(code, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX }, reportDiagnostics: true }).diagnostics?.length, 0);
  const svg = generateStaticSvg(icon, variant, 48, 3, "#741de2");
  assert.match(svg, /width="48" height="48"/);
  assert.match(svg, /color="#741de2"/);
  assert.match(svg, variant === "Lined" ? /stroke-width="3"/ : /stroke-width="1.5"/);
  for (const trigger of ["hover", "click", "loop", "mount"] as const) {
    const configured = generateSpecComponent(icon, variant, { ...spec, trigger });
    assert.match(configured, trigger === "hover" ? /onMouseEnter=\{handleMouseEnter\}/ : trigger === "click" ? /onClick=\{handleClick\}/ : /useEffect\(\(\) => \{/);
    assert.equal(ts.transpileModule(configured, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX }, reportDiagnostics: true }).diagnostics?.length, 0);
  }
}
const numericIcon = getAllIcons().find((item) => item.name === "3D Cube")!;
const numericSpec = loadIconMotion(numericIcon.id).Lined!;
const numericCode = generateSpecComponent(numericIcon, "Lined", numericSpec);
assert.match(numericCode, /const Icon3DCubeLinedIcon =/);
assert.equal(ts.transpileModule(numericCode, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX }, reportDiagnostics: true }).diagnostics?.length, 0);
console.log("Workspace export regression checks passed: both styles, appearance parity, four triggers, numeric names, and valid TSX.");
