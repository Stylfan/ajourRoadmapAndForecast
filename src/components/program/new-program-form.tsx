"use client";

import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createProgramAction } from "@/modules/programs/actions";
import { SettingsFields, type SettingsValues } from "./settings-fields";

/** A program is a name, a purpose and its settings; the roadmap is filled in afterwards. */
export function NewProgramForm({ today }: { today: string }) {
  const t = useTranslations("programs.create");
  const errors = useTranslations("projects.errors");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [settings, setSettings] = useState<SettingsValues>({
    periodModel: "seasons",
    startDate: today,
    quarterHorizon: 2,
    costPerQuarter: null,
    deviationPct: 10,
  });

  return (
    <Card>
      <CardContent>
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            startTransition(async () => {
              const result = await createProgramAction({ ...settings, name, goal });
              if (!result.ok) {
                toast.error(errors(result.error));
                return;
              }
              router.push(`/programs/${result.data}`);
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="program-name">{t("name")}</Label>
            <Input
              id="program-name"
              required
              maxLength={80}
              value={name}
              placeholder={t("namePlaceholder")}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="program-goal">{t("goal")}</Label>
            <Textarea
              id="program-goal"
              maxLength={300}
              rows={2}
              value={goal}
              placeholder={t("goalPlaceholder")}
              onChange={(e) => setGoal(e.target.value)}
            />
          </div>
          <SettingsFields values={settings} onChange={setSettings} idPrefix="new-program" />
          <div>
            <Button type="submit" disabled={pending || !name.trim()}>
              {pending ? t("creating") : t("submit")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
