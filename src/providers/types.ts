import type { DraftInput, DraftPlan, ProviderName } from "../domain.js";

export interface DraftProvider {
  readonly name: ProviderName;
  enhance(input: DraftInput, basePlan: DraftPlan): Promise<DraftPlan>;
}
