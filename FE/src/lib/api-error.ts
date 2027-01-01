import type { ProblemDetails } from "@/types/api";

export class ApiError extends Error {
  public readonly status: number;

  public readonly problem: ProblemDetails;

  public constructor(status: number, problem: ProblemDetails) {
    super(problem.detail ?? problem.title ?? `Request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.problem = problem;
  }

  public get isNetworkError(): boolean {
    return this.status === 0;
  }

  public get fieldErrors(): Record<string, string[]> {
    return this.problem.errors ?? {};
  }
}
