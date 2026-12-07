import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { NewProgramForm } from "@/components/program/new-program-form";
import { PageHeader } from "@/components/ui/page-header";
import { requireOrgContext } from "@/core/auth/guard";
import { todayInCopenhagen } from "@/core/dates";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("programs.create");
  return { title: t("title") };
}

/** A new program (docs/adr/0015): name, purpose and how its periods run. */
export default async function NewProgramPage() {
  const context = await requireOrgContext();
  if (!context) redirect("/login");
  const t = await getTranslations("programs.create");
  return (
    <div className="flex max-w-2xl flex-col gap-[26px]">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <NewProgramForm today={todayInCopenhagen()} />
    </div>
  );
}
