import { IdFormat } from "@farooq-teqniqly-us/domainid";

// @ts-expect-error -- Fails the type check if the package's types resolve to `any`.
export const format = new IdFormat(42);
