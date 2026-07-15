import handler from "vinext/server/app-router-entry";

type WorkerEnvironment = Record<string, unknown>;

type WorkerExecutionContext = {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
};

const worker = {
  fetch(
    request: Request,
    environment: WorkerEnvironment,
    context: WorkerExecutionContext,
  ): Promise<Response> {
    return handler.fetch(request, environment, context);
  },
};

export default worker;
