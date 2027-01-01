import type { RunStepWithDetailsDto } from "@checklog/shared/api"
import type { RunStatus } from "@checklog/shared/domain"

export function canActOnRunStep(runStatus: RunStatus, step: RunStepWithDetailsDto) {
  return runStatus === "in_progress"
    && step.status === "pending"
    && !step.blocked
    && step.canAct
    // The approval step must have an approval object - which is
    // created when all previous steps are done
    && (step.templateStep.kind !== "approval" || step.approval != null)
}
