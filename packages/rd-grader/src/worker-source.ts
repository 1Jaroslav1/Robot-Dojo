/**
 * Source of the module Web Worker that hosts Pyodide. It is created from a Blob URL so no bundler
 * worker support is needed; Pyodide is loaded with a dynamic import of pyodide.mjs from a pinned CDN
 * (the classic pyodide.js of the 314.x line does not load via importScripts).
 */
export function buildWorkerSource(indexURL: string, packages: string[], runnerSource: string): string {
  return `
var INDEX_URL = ${JSON.stringify(indexURL)};
var PACKAGES = ${JSON.stringify(packages)};
var RUNNER = ${JSON.stringify(runnerSource)};
var pyodide = null;
var runFn = null;
var ready = (async function () {
  var mod = await import(INDEX_URL + "pyodide.mjs");
  pyodide = await mod.loadPyodide({ indexURL: INDEX_URL });
  if (PACKAGES.length) await pyodide.loadPackage(PACKAGES);
  var ns = pyodide.globals.get("dict")();
  pyodide.runPython(RUNNER, { globals: ns });
  runFn = ns.get("run");
})();
ready.then(
  function () { postMessage({ type: "ready" }); },
  function (e) { postMessage({ type: "load-error", error: String(e && e.message || e) }); }
);
function toPlain(v) {
  if (v && typeof v.toJs === "function") {
    var out = v.toJs({ dict_converter: Object.fromEntries, create_pyproxies: false });
    v.destroy();
    return out;
  }
  return v;
}
self.onmessage = async function (e) {
  var msg = e.data;
  if (!msg || msg.type !== "run") return;
  try {
    await ready;
    var l = pyodide.toPy(msg.learner);
    var t = pyodide.toPy(msg.tests);
    var res = runFn(l, t);
    l.destroy(); t.destroy();
    postMessage({ type: "result", id: msg.id, result: toPlain(res) });
  } catch (err) {
    postMessage({ type: "result", id: msg.id, error: String(err && err.message || err) });
  }
};
`;
}
