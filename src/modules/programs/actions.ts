"use server";

import { revalidatePath } from "next/cache";
import { action } from "@/modules/projects/action-helpers";
import type { Result } from "@/modules/projects/types";
import {
  addProgramMilestone,
  createProgram,
  moveProgramMilestone,
  removeProgramMilestone,
  setProgramMilestoneDone,
  setSizePoints,
  updateProgramMilestone,
  updateProgramSettings,
} from "./service";
import {
  MoveProgramMilestoneSchema,
  NewProgramMilestoneSchema,
  NewProgramSchema,
  ProgramMilestoneDoneSchema,
  ProgramMilestoneIdSchema,
  SetSizePointsSchema,
  UpdateProgramMilestoneSchema,
  UpdateProgramSettingsSchema,
} from "./validation";

/**
 * The program pages' server actions. Each one goes through `action`, which
 * resolves the caller's workspace, validates the payload and runs one
 * transaction; the services check every id against its program.
 */

/** The program page lives under /programs; `action` refreshes /projects. */
function refresh<T>(result: Result<T>, projectId: string | null): Result<T> {
  if (result.ok && projectId) revalidatePath(`/programs/${projectId}`);
  return result;
}

const idOf = (result: Result<string>) => (result.ok ? result.data : null);

export async function createProgramAction(raw: unknown): Promise<Result<string>> {
  return action(NewProgramSchema, raw, (tx, ctx, input) => createProgram(tx, ctx, input));
}

export async function updateProgramSettingsAction(raw: unknown): Promise<Result<string>> {
  const result = await action(UpdateProgramSettingsSchema, raw, async (tx, _ctx, input) => {
    await updateProgramSettings(tx, input);
    return input.projectId;
  });
  return refresh(result, idOf(result));
}

export async function setSizePointsAction(raw: unknown): Promise<Result<string>> {
  const result = await action(SetSizePointsSchema, raw, async (tx, ctx, input) => {
    await setSizePoints(tx, ctx, input);
    return input.projectId;
  });
  return refresh(result, idOf(result));
}

export async function addProgramMilestoneAction(raw: unknown): Promise<Result<string>> {
  const result = await action(NewProgramMilestoneSchema, raw, async (tx, ctx, input) => {
    await addProgramMilestone(tx, ctx, input.projectId, input.title);
    return input.projectId;
  });
  return refresh(result, idOf(result));
}

export async function updateProgramMilestoneAction(raw: unknown): Promise<Result<string>> {
  const result = await action(UpdateProgramMilestoneSchema, raw, (tx, _ctx, input) =>
    updateProgramMilestone(tx, input),
  );
  return refresh(result, idOf(result));
}

export async function setProgramMilestoneDoneAction(raw: unknown): Promise<Result<string>> {
  const result = await action(ProgramMilestoneDoneSchema, raw, (tx, _ctx, input) =>
    setProgramMilestoneDone(tx, input.milestoneId, input.done),
  );
  return refresh(result, idOf(result));
}

export async function moveProgramMilestoneAction(raw: unknown): Promise<Result<string>> {
  const result = await action(MoveProgramMilestoneSchema, raw, (tx, _ctx, input) =>
    moveProgramMilestone(tx, input.milestoneId, input.direction),
  );
  return refresh(result, idOf(result));
}

export async function removeProgramMilestoneAction(raw: unknown): Promise<Result<string>> {
  const result = await action(ProgramMilestoneIdSchema, raw, (tx, _ctx, input) =>
    removeProgramMilestone(tx, input.milestoneId),
  );
  return refresh(result, idOf(result));
}
