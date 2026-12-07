import { z } from "zod";
import { PERIOD_MODELS, SIZES, SIZE_LEVELS } from "@/core/db/schema";
import { id, isoDate, shortText } from "@/modules/projects/validation";
import { MAX_POINTS } from "./sizes";

/** Input schemas for the program pages (docs/adr/0015). */

const points = z.number().int().min(0).max(MAX_POINTS);
const kroner = z.number().int().min(0).max(999_999_999);

export const ProgramSettingsFields = z.object({
  periodModel: z.enum(PERIOD_MODELS),
  startDate: isoDate,
  quarterHorizon: z.number().int().min(1).max(8),
  costPerQuarter: kroner.nullable(),
  deviationPct: z.number().int().min(1).max(100),
});

export const NewProgramSchema = ProgramSettingsFields.extend({
  name: shortText(80).min(1),
  goal: shortText(300),
});

export const UpdateProgramSettingsSchema = ProgramSettingsFields.extend({ projectId: id });

export const SetSizePointsSchema = z.object({
  projectId: id,
  level: z.enum(SIZE_LEVELS),
  size: z.enum(SIZES),
  points,
});

export const NewProgramMilestoneSchema = z.object({
  projectId: id,
  title: shortText(120).min(1),
});

export const UpdateProgramMilestoneSchema = z.object({
  milestoneId: id,
  title: shortText(120).min(1),
  description: shortText(600),
  scopeOverride: points.nullable(),
});

export const MoveProgramMilestoneSchema = z.object({
  milestoneId: id,
  direction: z.enum(["up", "down"]),
});

export const ProgramMilestoneDoneSchema = z.object({ milestoneId: id, done: z.boolean() });

export const ProgramMilestoneIdSchema = z.object({ milestoneId: id });
