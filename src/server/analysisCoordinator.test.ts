import { describe, expect, test } from "bun:test";
import type { AnalyzeResult } from "../shared/analyze";
import { createAnalysisCoordinator } from "./analysisCoordinator";

function createAnalyzeResult(updatedAt: string): AnalyzeResult {
  return {
    meta: {
      rootDir: "/tmp/project",
      updatedAt,
      watchEnabled: true,
    },
    fileStructure: {
      include: ["*.ts"],
      moduleCount: 1,
      folderCount: 1,
    },
    imports: {
      external: {},
      internal: {},
    },
    packages: [],
  };
}

describe("createAnalysisCoordinator", () => {
  test("starts analysis once and shares the in-flight result", async () => {
    let resolveAnalysis!: (result: AnalyzeResult) => void;
    let calls = 0;

    const expectedResult = createAnalyzeResult("2024-01-01T00:00:00.000Z");
    const coordinator = createAnalysisCoordinator(
      () =>
        new Promise<AnalyzeResult>((resolve) => {
          calls += 1;
          resolveAnalysis = resolve;
        }),
    );

    const startPromise = coordinator.start();
    const resultPromise = coordinator.getResult();

    expect(calls).toBe(1);

    resolveAnalysis(expectedResult);

    const [startResult, result] = await Promise.all([
      startPromise,
      resultPromise,
    ]);

    expect(startResult).toEqual(expectedResult);
    expect(result).toEqual(expectedResult);
    expect(coordinator.currentResult).toEqual(expectedResult);
  });

  test("returns the stored result without re-running analysis", async () => {
    let calls = 0;
    const initialResult = createAnalyzeResult("2024-01-01T00:00:00.000Z");
    const refreshedResult = createAnalyzeResult("2024-01-01T00:05:00.000Z");
    const coordinator = createAnalysisCoordinator(async () => {
      calls += 1;
      return initialResult;
    });

    await coordinator.start();
    coordinator.setCurrentResult(refreshedResult);

    expect(await coordinator.getResult()).toEqual(refreshedResult);
    expect(calls).toBe(1);
  });
});
