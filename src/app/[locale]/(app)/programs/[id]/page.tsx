import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ColumnsPreview } from "@/components/program/columns-preview";
import { MilestonesCard } from "@/components/program/milestones-card";
import { SettingsCard } from "@/components/program/settings-card";
import { SizesCard } from "@/components/program/sizes-card";
import { PageHeader } from "@/components/ui/page-header";
import { requireOrgContext } from "@/core/auth/guard";
import { todayInCopenhagen } from "@/core/dates";
import { roadmapColumns } from "@/modules/programs/periods";
import { cumulativeScopes } from "@/modules/programs/scope";
import { getProgram, projectKind } from "@/modules/programs/service";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const context = await requireOrgContext();
  if (!context) return {};
  const { id } = await params;
  const full = await getProgram(context, id);
  return { title: full?.project.name };
}

/**
 * One program (docs/adr/0015). Read through the workspace's own context,
 * so another workspace's id is simply not there; a small project's id is
 * sent to the project page instead.
 */
export default async function ProgramPage({ params }: Params) {
  const context = await requireOrgContext();
  if (!context) redirect("/login");
  const { id } = await params;
  const full = await getProgram(context, id);
  if (!full) {
    if ((await projectKind(context, id)) === "project") redirect(`/projects/${id}`);
    notFound();
  }
  const t = await getTranslations("programs");
  const { project, settings, sizes, milestones } = full;

  const columns = roadmapColumns(
    { model: settings.periodModel, startDate: settings.startDate },
    todayInCopenhagen(),
    settings.quarterHorizon,
  );
  // Goals arrive in the next slice; until then a milestone's own scope is its override or nothing.
  const scopes = cumulativeScopes(
    milestones.map((m) => ({ id: m.id, seq: m.seq, scopeOverride: m.scopeOverride, computed: 0 })),
  );

  return (
    <div className="flex flex-col gap-[26px]">
      <PageHeader kicker={t("badge")} title={project.name} subtitle={project.goal || undefined} />
      <ColumnsPreview columns={columns} />
      <MilestonesCard
        projectId={project.id}
        milestones={milestones.map((m) => ({
          id: m.id,
          seq: m.seq,
          title: m.title,
          description: m.description,
          scopeOverride: m.scopeOverride,
          done: Boolean(m.doneAt),
          cumulative: scopes.find((s) => s.id === m.id)?.cumulative ?? 0,
        }))}
      />
      <div className="grid gap-[26px] lg:grid-cols-2">
        <SizesCard projectId={project.id} sizes={sizes} />
        <SettingsCard
          projectId={project.id}
          initial={{
            periodModel: settings.periodModel,
            startDate: settings.startDate,
            quarterHorizon: settings.quarterHorizon,
            costPerQuarter: settings.costPerQuarter,
            deviationPct: settings.deviationPct,
          }}
        />
      </div>
    </div>
  );
}
