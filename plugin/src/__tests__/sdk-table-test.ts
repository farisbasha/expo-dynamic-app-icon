// The README's "Expo SDK support" table must say exactly what CI builds:
// every SDK row marked "Yes" has a job in .github/workflows/sdk-matrix.yml,
// and every job has a row. The supported range in the README intro and the
// `expo` peer dependency must start at the oldest SDK CI builds.
import * as fs from "fs";
import * as path from "path";

const root = path.join(__dirname, "..", "..", "..");
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf8");

function matrixSdks(workflow: string, job: "android" | "ios"): number[] {
  const start = workflow.search(new RegExp(`^  ${job}:\\s*$`, "m"));
  expect(start).toBeGreaterThan(-1);
  const rest = workflow.slice(start + 1);
  const next = rest.search(/^ {2}[a-z][\w-]*:\s*$/m);
  const block = next === -1 ? rest : rest.slice(0, next);
  // An SDK can have more than one job (for example CocoaPods and SwiftPM).
  return [
    ...new Set(
      [...block.matchAll(/^\s*- \{ sdk: (\d+),/gm)].map((m) => Number(m[1])),
    ),
  ].sort((a, b) => a - b);
}

function tableRows(readme: string) {
  const start = readme.indexOf("<!-- sdk-table:start");
  const end = readme.indexOf("<!-- sdk-table:end -->");
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return readme
    .slice(start, end)
    .split("\n")
    .map((line) =>
      line.match(/^\| (\d+) \| ([\d.]+) \| (Yes|–) \| (Yes[^|]*|–) \|$/),
    )
    .filter((m): m is RegExpMatchArray => m !== null)
    .map((m) => ({
      sdk: Number(m[1]),
      android: m[3] === "Yes",
      ios: m[4].startsWith("Yes"),
    }));
}

describe("README Expo SDK table", () => {
  const workflow = read(".github/workflows/sdk-matrix.yml");
  const readme = read("README.md");
  const rows = tableRows(readme);
  const sdks = (pick: (r: (typeof rows)[number]) => boolean) =>
    rows
      .filter(pick)
      .map((r) => r.sdk)
      .sort((a, b) => a - b);

  it("has a row for every SDK and no gaps", () => {
    const all = sdks(() => true);
    expect(all.length).toBeGreaterThan(0);
    expect(new Set(all).size).toBe(all.length);
    for (let i = 1; i < all.length; i++) expect(all[i]).toBe(all[i - 1] + 1);
  });

  it("marks Android exactly as the Android matrix builds", () => {
    expect(sdks((r) => r.android)).toEqual(matrixSdks(workflow, "android"));
  });

  it("marks iOS exactly as the iOS matrix builds", () => {
    expect(sdks((r) => r.ios)).toEqual(matrixSdks(workflow, "ios"));
  });

  it("matches the range in the README intro and the expo peer dependency", () => {
    const all = sdks(() => true);
    const [min, max] = [all[0], all[all.length - 1]];
    expect(readme).toContain(
      `Expo SDK ${min} to ${max}, in a development build`,
    );
    expect(readme).toContain(`Tested on every Expo SDK from ${min} to ${max}.`);
    const pkg = JSON.parse(read("package.json"));
    expect(pkg.peerDependencies.expo).toBe(`>=${min}.0.0`);
  });
});
