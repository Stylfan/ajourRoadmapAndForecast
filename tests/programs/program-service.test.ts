import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { withOrgContext } from "@/core/db/tenant";
import { createProjectFromProposal } from "@/modules/projects/plan";
import {
  addProgramMilestone,
  createProgram,
  getProgram,
  moveProgramMilestone,
  removeProgramMilestone,
  setSizePoints,
  updateProgramMilestone,
  updateProgramSettings,
} from "@/modules/programs/service";
import { adminPool } from "../helpers/db";
import { seedWorkspace } from "../helpers/workspace";

/**
 * Programs end to end against the real database, as an ordinary member:
 * creation seeds the settings and the default sizes, milestones keep
 * their numbers through moves and removals, and an id from a small
 * project or another workspace is refused.
 */

let admin: Pool;
let ctx: { orgId: string; userId: string };
let other: { orgId: string; userId: string };
let programId: string;

const base = {
  periodModel: "seasons" as const,
  startDate: "2025-09-01",
  quarterHorizon: 2,
  costPerQuarter: 3_575_000,
  deviationPct: 10,
};

beforeAll(async () => {
  admin = adminPool();
  ctx = await seedWorkspace(admin, "prog_a");
  other = await seedWorkspace(admin, "prog_b");
  programId = await withOrgContext(ctx, (tx) =>
    createProgram(tx, ctx, { ...base, name: "Nyt kernesystem", goal: "MR4 ud" }),
  );
});

afterAll(async () => {
  await admin.query(`delete from organizations where id = any($1)`, [[ctx.orgId, other.orgId]]);
  await admin.end();
});

const titles = async () =>
  (await getProgram(ctx, programId))!.milestones.map((m) => [m.seq, m.title]);

describe("creating a program", () => {
  it("stores the settings and starts from the default sizes", async () => {
    const full = await getProgram(ctx, programId);
    expect(full?.project.kind).toBe("program");
    expect(full?.settings).toMatchObject({ periodModel: "seasons", startDate: "2025-09-01" });
    expect(full?.sizes.feature).toEqual({ XS: 20, S: 40, M: 60, L: 100, XL: 150 });
    expect(full?.sizes.goal.XXL).toBe(1000);
  });

  it("lets the program choose its own points per size", async () => {
    await withOrgContext(ctx, (tx) =>
      setSizePoints(tx, ctx, { projectId: programId, level: "feature", size: "S", points: 12 }),
    );
    expect((await getProgram(ctx, programId))!.sizes.feature.S).toBe(12);
  });

  it("changes its period model", async () => {
    await withOrgContext(ctx, (tx) =>
      updateProgramSettings(tx, { ...base, projectId: programId, periodModel: "calendar" }),
    );
    expect((await getProgram(ctx, programId))!.settings.periodModel).toBe("calendar");
  });
});

describe("program milestones", () => {
  it("number themselves in order and keep the numbers through a move", async () => {
    await withOrgContext(ctx, async (tx) => {
      await addProgramMilestone(tx, ctx, programId, "Medlemskab");
      await addProgramMilestone(tx, ctx, programId, "Kontingent");
      await addProgramMilestone(tx, ctx, programId, "Studieforsikring");
    });
    expect(await titles()).toEqual([
      [1, "Medlemskab"],
      [2, "Kontingent"],
      [3, "Studieforsikring"],
    ]);
    const third = (await getProgram(ctx, programId))!.milestones[2]!;
    await withOrgContext(ctx, (tx) => moveProgramMilestone(tx, third.id, "up"));
    expect(await titles()).toEqual([
      [1, "Medlemskab"],
      [2, "Studieforsikring"],
      [3, "Kontingent"],
    ]);
  });

  it("close the gap when one is removed", async () => {
    const second = (await getProgram(ctx, programId))!.milestones[1]!;
    await withOrgContext(ctx, (tx) => removeProgramMilestone(tx, second.id));
    expect(await titles()).toEqual([
      [1, "Medlemskab"],
      [2, "Kontingent"],
    ]);
  });

  it("take a hand-typed scope", async () => {
    const first = (await getProgram(ctx, programId))!.milestones[0]!;
    await withOrgContext(ctx, (tx) =>
      updateProgramMilestone(tx, {
        milestoneId: first.id,
        title: "Medlemskab",
        description: "",
        scopeOverride: 2542,
      }),
    );
    expect((await getProgram(ctx, programId))!.milestones[0]!.scopeOverride).toBe(2542);
  });
});

describe("ids from elsewhere", () => {
  it("refuses a small project as a program", async () => {
    const projectId = await createProjectFromProposal(
      ctx,
      { name: "Lille projekt", goal: "", budget: null, milestones: [], tasks: [] },
      "",
      null,
    );
    expect(await getProgram(ctx, projectId)).toBeNull();
    await expect(
      withOrgContext(ctx, (tx) => addProgramMilestone(tx, ctx, projectId, "Nej")),
    ).rejects.toThrow("notFound");
  });

  it("refuses another workspace's program and milestone", async () => {
    expect(await getProgram(other, programId)).toBeNull();
    const first = (await getProgram(ctx, programId))!.milestones[0]!;
    await expect(
      withOrgContext(other, (tx) => removeProgramMilestone(tx, first.id)),
    ).rejects.toThrow("notFound");
    expect(await titles()).toHaveLength(2);
  });
});
