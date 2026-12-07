import { and, asc, eq, gt, lt, sql } from "drizzle-orm";
import type { z } from "zod";
import { programMilestones, programSettings, programSizes, projects } from "@/core/db/schema";
import { withOrgContext, type AppTransaction, type OrgContext } from "@/core/db/tenant";
import { NotFound } from "@/modules/projects/action-helpers";
import { recordEvent } from "@/modules/projects/events";
import { defaultSizeRows, type SizeTable } from "./sizes";
import type {
  NewProgramSchema,
  SetSizePointsSchema,
  UpdateProgramMilestoneSchema,
  UpdateProgramSettingsSchema,
} from "./validation";

/**
 * Programs: create one, read it whole, change its settings, sizes and
 * milestones (docs/adr/0015). Every function runs inside the caller's
 * workspace transaction, so RLS already hides other workspaces; on top of
 * that, every id is checked against the program it claims to belong to,
 * and a small project's id is refused as a program.
 */

export async function createProgram(
  tx: AppTransaction,
  ctx: OrgContext,
  input: z.infer<typeof NewProgramSchema>,
): Promise<string> {
  const [project] = await tx
    .insert(projects)
    .values({
      orgId: ctx.orgId,
      kind: "program",
      name: input.name,
      goal: input.goal,
      createdBy: ctx.userId,
    })
    .returning({ id: projects.id });
  const projectId = project!.id;
  await tx.insert(programSettings).values({
    projectId,
    orgId: ctx.orgId,
    periodModel: input.periodModel,
    startDate: input.startDate,
    quarterHorizon: input.quarterHorizon,
    costPerQuarter: input.costPerQuarter,
    deviationPct: input.deviationPct,
  });
  await tx
    .insert(programSizes)
    .values(defaultSizeRows().map((row) => ({ ...row, orgId: ctx.orgId, projectId })));
  await recordEvent(tx, ctx, projectId, "project.created", { name: input.name });
  return projectId;
}

/** The program row, or NotFound when the id is not a program in this workspace. */
export async function requireProgram(tx: AppTransaction, projectId: string) {
  const [row] = await tx
    .select()
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.kind, "program")))
    .limit(1);
  if (!row) throw new NotFound();
  return row;
}

export async function readProgram(tx: AppTransaction, projectId: string) {
  const project = await requireProgram(tx, projectId);
  const [settings] = await tx
    .select()
    .from(programSettings)
    .where(eq(programSettings.projectId, projectId))
    .limit(1);
  if (!settings) throw new NotFound();
  const sizeRows = await tx
    .select()
    .from(programSizes)
    .where(eq(programSizes.projectId, projectId));
  const sizes: SizeTable = { feature: {}, goal: {} };
  for (const row of sizeRows) sizes[row.level][row.size] = row.points;
  const milestones = await tx
    .select()
    .from(programMilestones)
    .where(eq(programMilestones.projectId, projectId))
    .orderBy(asc(programMilestones.seq));
  return { project, settings, sizes, milestones };
}

export type ProgramFull = Awaited<ReturnType<typeof readProgram>>;

export async function getProgram(ctx: OrgContext, projectId: string): Promise<ProgramFull | null> {
  return withOrgContext(ctx, async (tx) => {
    try {
      return await readProgram(tx, projectId);
    } catch (error) {
      if (error instanceof NotFound) return null;
      throw error;
    }
  });
}

/** The kind of a project in this workspace, for routing between the two page sets. */
export async function projectKind(ctx: OrgContext, projectId: string) {
  return withOrgContext(ctx, async (tx) => {
    const [row] = await tx
      .select({ kind: projects.kind })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
    return row?.kind ?? null;
  });
}

export async function updateProgramSettings(
  tx: AppTransaction,
  input: z.infer<typeof UpdateProgramSettingsSchema>,
) {
  await requireProgram(tx, input.projectId);
  await tx
    .update(programSettings)
    .set({
      periodModel: input.periodModel,
      startDate: input.startDate,
      quarterHorizon: input.quarterHorizon,
      costPerQuarter: input.costPerQuarter,
      deviationPct: input.deviationPct,
    })
    .where(eq(programSettings.projectId, input.projectId));
}

export async function setSizePoints(
  tx: AppTransaction,
  ctx: OrgContext,
  input: z.infer<typeof SetSizePointsSchema>,
) {
  await requireProgram(tx, input.projectId);
  if (input.level === "feature" && input.size === "XXL") throw new NotFound();
  await tx
    .insert(programSizes)
    .values({ ...input, orgId: ctx.orgId })
    .onConflictDoUpdate({
      target: [programSizes.projectId, programSizes.level, programSizes.size],
      set: { points: input.points },
    });
}

/** The milestone and its program, refusing an id that is not a program milestone here. */
async function requireMilestone(tx: AppTransaction, milestoneId: string) {
  const [row] = await tx
    .select()
    .from(programMilestones)
    .where(eq(programMilestones.id, milestoneId))
    .limit(1);
  if (!row) throw new NotFound();
  await requireProgram(tx, row.projectId);
  return row;
}

export async function addProgramMilestone(
  tx: AppTransaction,
  ctx: OrgContext,
  projectId: string,
  title: string,
) {
  await requireProgram(tx, projectId);
  const [last] = await tx
    .select({ max: sql<number>`coalesce(max(${programMilestones.seq}), 0)` })
    .from(programMilestones)
    .where(eq(programMilestones.projectId, projectId));
  await tx
    .insert(programMilestones)
    .values({ orgId: ctx.orgId, projectId, title, seq: Number(last?.max ?? 0) + 1 });
}

export async function updateProgramMilestone(
  tx: AppTransaction,
  input: z.infer<typeof UpdateProgramMilestoneSchema>,
) {
  const row = await requireMilestone(tx, input.milestoneId);
  await tx
    .update(programMilestones)
    .set({
      title: input.title,
      description: input.description,
      scopeOverride: input.scopeOverride,
    })
    .where(eq(programMilestones.id, row.id));
  return row.projectId;
}

export async function setProgramMilestoneDone(
  tx: AppTransaction,
  milestoneId: string,
  done: boolean,
) {
  const row = await requireMilestone(tx, milestoneId);
  await tx
    .update(programMilestones)
    .set({ doneAt: done ? new Date() : null })
    .where(eq(programMilestones.id, row.id));
  return row.projectId;
}

/**
 * Swaps a milestone with its neighbour. The unique (program, seq) index
 * forbids two rows on one number even for a moment, so the moving row
 * parks on a negative number first.
 */
export async function moveProgramMilestone(
  tx: AppTransaction,
  milestoneId: string,
  direction: "up" | "down",
) {
  const row = await requireMilestone(tx, milestoneId);
  const [neighbour] = await tx
    .select()
    .from(programMilestones)
    .where(
      and(
        eq(programMilestones.projectId, row.projectId),
        direction === "up"
          ? lt(programMilestones.seq, row.seq)
          : gt(programMilestones.seq, row.seq),
      ),
    )
    .orderBy(direction === "up" ? sql`${programMilestones.seq} desc` : asc(programMilestones.seq))
    .limit(1);
  if (!neighbour) return row.projectId;
  await tx.update(programMilestones).set({ seq: -row.seq }).where(eq(programMilestones.id, row.id));
  await tx
    .update(programMilestones)
    .set({ seq: row.seq })
    .where(eq(programMilestones.id, neighbour.id));
  await tx
    .update(programMilestones)
    .set({ seq: neighbour.seq })
    .where(eq(programMilestones.id, row.id));
  return row.projectId;
}

/** Removes a milestone and closes the gap, so the numbers stay M1, M2, M3. */
export async function removeProgramMilestone(tx: AppTransaction, milestoneId: string) {
  const row = await requireMilestone(tx, milestoneId);
  await tx.delete(programMilestones).where(eq(programMilestones.id, row.id));
  const later = await tx
    .select({ id: programMilestones.id, seq: programMilestones.seq })
    .from(programMilestones)
    .where(and(eq(programMilestones.projectId, row.projectId), gt(programMilestones.seq, row.seq)))
    .orderBy(asc(programMilestones.seq));
  for (const m of later) {
    await tx
      .update(programMilestones)
      .set({ seq: m.seq - 1 })
      .where(eq(programMilestones.id, m.id));
  }
  return row.projectId;
}
