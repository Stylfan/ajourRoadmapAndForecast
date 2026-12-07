"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/project/confirm-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Result } from "@/modules/projects/types";
import {
  moveProgramMilestoneAction,
  removeProgramMilestoneAction,
  setProgramMilestoneDoneAction,
  updateProgramMilestoneAction,
} from "@/modules/programs/actions";
import { MAX_POINTS } from "@/modules/programs/sizes";

export type MilestoneRowView = {
  id: string;
  seq: number;
  title: string;
  description: string;
  scopeOverride: number | null;
  done: boolean;
  /** Its own points plus every earlier milestone's. */
  cumulative: number;
};

/** One milestone: its number, name, description, own scope and place in the order. */
export function MilestoneRow({
  milestone,
  first,
  last,
}: {
  milestone: MilestoneRowView;
  first: boolean;
  last: boolean;
}) {
  const t = useTranslations("programs.milestones");
  const errors = useTranslations("projects.errors");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState(milestone.title);
  const [description, setDescription] = useState(milestone.description);
  const [scope, setScope] = useState(milestone.scopeOverride?.toString() ?? "");
  const code = t("code", { seq: milestone.seq });
  const id = (name: string) => `pm-${milestone.id}-${name}`;

  const parsedScope = scope.trim() === "" ? null : Math.round(Number(scope));
  const scopeValid =
    parsedScope === null ||
    (Number.isFinite(parsedScope) && parsedScope >= 0 && parsedScope <= MAX_POINTS);
  const changed =
    title.trim() !== milestone.title ||
    description.trim() !== milestone.description ||
    parsedScope !== milestone.scopeOverride;

  const run = (call: () => Promise<Result<string>>, success?: string) =>
    startTransition(async () => {
      const result = await call();
      if (!result.ok) {
        toast.error(errors(result.error));
        return;
      }
      if (success) toast.success(success);
      router.refresh();
    });

  return (
    <li className="border-border flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="bg-primary text-primary-foreground rounded-md px-2 py-0.5 text-xs font-semibold">
          {code}
        </span>
        <span className="text-meta flex-1 text-xs">
          {t("cumulative", { code, points: milestone.cumulative.toLocaleString("da-DK") })}
        </span>
        <label className="flex items-center gap-1.5 text-xs">
          <input
            type="checkbox"
            checked={milestone.done}
            disabled={pending}
            onChange={(e) =>
              run(() =>
                setProgramMilestoneDoneAction({
                  milestoneId: milestone.id,
                  done: e.target.checked,
                }),
              )
            }
          />
          {t("done")}
        </label>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={pending || first}
          aria-label={t("up", { code })}
          onClick={() =>
            run(() => moveProgramMilestoneAction({ milestoneId: milestone.id, direction: "up" }))
          }
        >
          <ArrowUp aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={pending || last}
          aria-label={t("down", { code })}
          onClick={() =>
            run(() => moveProgramMilestoneAction({ milestoneId: milestone.id, direction: "down" }))
          }
        >
          <ArrowDown aria-hidden />
        </Button>
      </div>
      <form
        className="grid gap-3 sm:grid-cols-[1fr_10rem]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim() || !scopeValid) return;
          run(
            () =>
              updateProgramMilestoneAction({
                milestoneId: milestone.id,
                title,
                description,
                scopeOverride: parsedScope,
              }),
            t("saved", { code }),
          );
        }}
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={id("title")}>{t("titleLabel")}</Label>
          <Input
            id={id("title")}
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={id("scope")}>{t("scope")}</Label>
          <Input
            id={id("scope")}
            type="number"
            min={0}
            max={MAX_POINTS}
            inputMode="numeric"
            placeholder={t("scopePlaceholder")}
            value={scope}
            aria-invalid={!scopeValid}
            aria-describedby={id("scope-hint")}
            onChange={(e) => setScope(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor={id("description")}>{t("description")}</Label>
          <Textarea
            id={id("description")}
            rows={2}
            maxLength={600}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <p id={id("scope-hint")} className="text-meta text-xs">
            {t("scopeHint")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button
            type="submit"
            size="sm"
            disabled={pending || !changed || !title.trim() || !scopeValid}
          >
            {t("save")}
          </Button>
          <ConfirmButton
            label={t("remove")}
            question={t("removeQuestion", { code })}
            detail={t("removeDetail")}
            confirmLabel={t("remove")}
            onConfirm={() => run(() => removeProgramMilestoneAction({ milestoneId: milestone.id }))}
          />
        </div>
      </form>
    </li>
  );
}
