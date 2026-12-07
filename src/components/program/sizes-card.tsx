"use client";

import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Size, SizeLevel } from "@/core/db/schema";
import { setSizePointsAction } from "@/modules/programs/actions";
import { LEVEL_SIZES, MAX_POINTS, type SizeTable } from "@/modules/programs/sizes";

/**
 * Points per size for features and business goals. Each cell saves when
 * it loses focus with a changed value, so a table of eleven numbers needs
 * no save button.
 */
export function SizesCard({ projectId, sizes }: { projectId: string; sizes: SizeTable }) {
  const t = useTranslations("programs.sizes");
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("body")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {(["goal", "feature"] as const).map((level) => (
          <fieldset key={level} className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium">{t(level)}</legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {LEVEL_SIZES[level].map((size) => (
                <SizeCell
                  key={size}
                  projectId={projectId}
                  level={level}
                  size={size}
                  points={sizes[level][size] ?? 0}
                />
              ))}
            </div>
          </fieldset>
        ))}
      </CardContent>
    </Card>
  );
}

function SizeCell({
  projectId,
  level,
  size,
  points,
}: {
  projectId: string;
  level: SizeLevel;
  size: Size;
  points: number;
}) {
  const t = useTranslations("programs.sizes");
  const errors = useTranslations("projects.errors");
  const router = useRouter();
  const [value, setValue] = useState(String(points));
  const [, startTransition] = useTransition();
  const id = `size-${level}-${size}`;

  const save = () => {
    const next = Math.round(Number(value));
    if (!Number.isFinite(next) || next < 0 || next > MAX_POINTS || value.trim() === "") {
      setValue(String(points));
      return;
    }
    if (next === points) return;
    startTransition(async () => {
      const result = await setSizePointsAction({ projectId, level, size, points: next });
      if (!result.ok) {
        toast.error(errors(result.error));
        setValue(String(points));
        return;
      }
      toast.success(t("saved", { size, points: next }));
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-meta text-xs font-medium">
        {size}
      </label>
      <Input
        id={id}
        type="number"
        min={0}
        max={MAX_POINTS}
        inputMode="numeric"
        value={value}
        aria-label={t("pointsLabel", { level: t(level), size })}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </div>
  );
}
