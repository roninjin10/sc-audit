import assert from "node:assert/strict";
import { box, C } from "../deck/lib/tty.ts";

// Capture only this process's writes. Exclude terminal and pipe latency.
function capture(render) {
  const write = process.stdout.write;
  let text = "";
  try {
    process.stdout.write = chunk => {
      text += chunk;
      return true;
    };
    render();
  } finally {
    process.stdout.write = write;
  }
  return text;
}

for (const rows of [4, 20]) {
  const lines = Array.from({ length: rows }, (_, i) => `Line ${i} ${C.green}ready${C.reset}`);
  const render = () => box("Agenda", lines);
  const output = capture(render);
  const visible = output.replace(/\x1b\[[0-9;]*m/g, "").trimEnd().split("\n");
  assert.equal(visible.length, rows + 4);
  assert.ok(visible.every(line => line.length === 78));
  assert.equal(visible[1].slice(1, -1).trim(), "Agenda");
  for (let i = 0; i < rows; i++) assert.equal(visible[i + 3].slice(1, -1).trim(), `Line ${i} ready`);

  const iterations = 500;
  function sample() {
    const start = performance.now();
    const text = capture(() => {
      for (let i = 0; i < iterations; i++) render();
    });
    const elapsed = performance.now() - start;
    assert.equal(text.length, output.length * iterations);
    return elapsed * 1000 / iterations;
  }

  sample();
  const samplesUs = Array.from({ length: 9 }, sample);
  const medianUs = [...samplesUs].sort((a, b) => a - b)[4];
  console.log(JSON.stringify({ bun: Bun.version, rows, iterations, medianUs, samplesUs }));
}
