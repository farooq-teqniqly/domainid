import { IdFormat } from "@farooq-teqniqly-us/domainid";

export function useLibrary() {
  const format: IdFormat = new IdFormat("TASK");
  const id: string = format.generate();
  const reparsed: string | undefined = format.tryParse(id.toLowerCase());
  return { id, reparsed, parsed: format.tryParse("task-7k2qxm9pzt") };
}
