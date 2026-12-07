"use client";

import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { updateProgramSettingsAction } from "@/modules/programs/actions";
import { SettingsFields, type SettingsValues } from "./settings-fields";

/** The program's settings, editable in place; the roadmap preview follows after a save. */
export function SettingsCard({
  projectId,
  initial,
}: {
  projectId: string;
  initial: SettingsValues;
}) {
  const t = useTranslations("programs.settings");
  const errors = useTranslations("projects.errors");
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [pending, startTransition] = useTransition();
  const changed = JSON.stringify(values) !== JSON.stringify(initial);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("body")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const result = await updateProgramSettingsAction({ ...values, projectId });
              if (!result.ok) {
                toast.error(errors(result.error));
                return;
              }
              toast.success(t("saved"));
              router.refresh();
            });
          }}
        >
          <SettingsFields values={values} onChange={setValues} idPrefix="program-settings" />
          <div>
            <Button type="submit" disabled={pending || !changed}>
              {pending ? t("saving") : t("save")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
