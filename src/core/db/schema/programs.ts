import {
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { domainId, organizations } from "./foundation";
import { projects } from "./projects";

/**
 * Programs: a project of kind "program", planned as a roadmap in periods
 * with a forecast from what has been delivered (docs/adr/0015). These
 * tables hang off `projects` and follow the same rules: `org_id` with a
 * cascading key to the workspace, forced RLS, an audit trigger and an
 * isolation test.
 */

const tenant = () =>
  text("org_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" });

const program = () =>
  text("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" });

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** calendar: Q1–Q4 from 1 January. seasons: autumn from 1 September. custom: from `start_date`. */
export const PERIOD_MODELS = ["calendar", "seasons", "custom"] as const;
export type PeriodModel = (typeof PERIOD_MODELS)[number];

/** Card levels that carry a size: a feature, or the business goal it breaks down. */
export const SIZE_LEVELS = ["feature", "goal"] as const;
export type SizeLevel = (typeof SIZE_LEVELS)[number];

export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export type Size = (typeof SIZES)[number];

export const programSettings = pgTable("program_settings", {
  projectId: program().primaryKey(),
  orgId: tenant(),
  periodModel: text("period_model").$type<PeriodModel>().notNull().default("seasons"),
  /** The program's first day; its first quarter is the one this date falls in (custom: starts on it). */
  startDate: date("start_date", { mode: "string" }).notNull(),
  /** Quarters shown as quarters from the current one before the roadmap switches to half-years. */
  quarterHorizon: integer("quarter_horizon").notNull().default(2),
  /** Whole kroner per quarter, for the price of a forecast; null means not tracked. */
  costPerQuarter: integer("cost_per_quarter"),
  /** Per cent a goal's features may differ from its estimate before the goal is flagged. */
  deviationPct: integer("deviation_pct").notNull().default(10),
  ...timestamps,
});

/** Points per size, per program and level. A card may still override its own points. */
export const programSizes = pgTable(
  "program_sizes",
  {
    orgId: tenant(),
    projectId: program(),
    level: text("level").$type<SizeLevel>().notNull(),
    size: text("size").$type<Size>().notNull(),
    points: integer("points").notNull(),
    ...timestamps,
  },
  (t) => [primaryKey({ columns: [t.projectId, t.level, t.size] })],
);

/**
 * A program milestone. No date: the forecast gives it one. Milestones are
 * cumulative in `seq` order, so M2's scope is M1's plus its own.
 */
export const programMilestones = pgTable(
  "program_milestones",
  {
    id: domainId("id"),
    orgId: tenant(),
    projectId: program(),
    /** 1-based position: M1, M2, … */
    seq: integer("seq").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    /** This milestone's own scope in points, typed by hand; null means computed from its goals. */
    scopeOverride: integer("scope_override"),
    doneAt: timestamp("done_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("program_milestones_seq_uq").on(t.projectId, t.seq),
    index("program_milestones_org_idx").on(t.orgId),
  ],
);
