import type { AnalyzeResult } from "../shared/analyze";

export function createAnalysisCoordinator(
  runAnalysis: () => Promise<AnalyzeResult>,
) {
  let result: AnalyzeResult | undefined;
  let pending: Promise<AnalyzeResult> | undefined;

  const storeResult = (nextResult: AnalyzeResult) => {
    result = nextResult;
    return nextResult;
  };

  const start = () => {
    if (!pending) {
      pending = runAnalysis().then(storeResult);
    }

    return pending;
  };

  const getResult = () => {
    if (result) {
      return Promise.resolve(result);
    }

    return start();
  };

  return {
    get currentResult() {
      return result;
    },
    getResult,
    setCurrentResult(nextResult: AnalyzeResult) {
      result = nextResult;
    },
    start,
  };
}