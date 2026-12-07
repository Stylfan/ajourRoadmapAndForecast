"use client";

import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { addProgramMilestoneAction } from "@/modules/programs/actions";
import { MilestoneRow, type MilestoneRowView } from "./milestone-row";

/** The program's milestones in order, each building on the ones before it. */
export function MilestonesCard({
  projectId,
  milestones,
}: {
  projectId: string;
  milestones: MilestoneRowView[];
}) {
  const t = useTranslations("programs.milestones");
  const errors = useTranslations("projects.errors");
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("body")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {milestones.length === 0 ? (
          <p className="text-meta text-sm">{t("empty")}</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {milestones.map((m, i) => (
              <MilestoneRow
                key={m.id}
                milestone={m}
                first={i === 0}
                last={i === milestones.length - 1}
              />
            ))}
          </ol>
        )}
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            startTransition(async () => {
              const result = await addProgramMilestoneAction({ projectId, title });
              if (!result.ok) {
                toast.error(errors(result.error));
                return;
              }
              setTitle("");
              router.refresh();
            });
          }}
        >
          <label htmlFor="new-program-milestone" className="sr-only">
            {t("addLabel")}
          </label>
          <Input
            id="new-program-milestone"
            value={title}
            maxLength={120}
            placeholder={t("addPlaceholder")}
            onChange={(e) => setTitle(e.target.value)}
            className="min-w-56 flex-1"
          />
          <Button type="submit" disabled={pending || !title.trim()}>
            {t("add")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
