"use client";

import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PeriodModel } from "@/core/db/schema";

const PERIOD_MODELS: PeriodModel[] = ["calendar", "seasons", "custom"];

export type SettingsValues = {
  periodModel: PeriodModel;
  startDate: string;
  quarterHorizon: number;
  costPerQuarter: number | null;
  deviationPct: number;
};

const SELECT =
  "border-input bg-card focus-visible:ring-ring h-9 w-full rounded-md border px-3 text-sm outline-none focus-visible:ring-2";

/** The program's settings as form fields, shared by the create form and the settings card. */
export function SettingsFields({
  values,
  onChange,
  idPrefix,
}: {
  values: SettingsValues;
  onChange: (next: SettingsValues) => void;
  idPrefix: string;
}) {
  const t = useTranslations("programs.settings");
  const set = <K extends keyof SettingsValues>(key: K, value: SettingsValues[K]) =>
    onChange({ ...values, [key]: value });
  const id = (name: string) => `${idPrefix}-${name}`;
  const whole = (raw: string) => (raw === "" ? null : Math.max(0, Math.round(Number(raw))));

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <Label htmlFor={id("model")}>{t("periodModel")}</Label>
        <select
          id={id("model")}
          className={SELECT}
          value={values.periodModel}
          onChange={(e) => set("periodModel", e.target.value as PeriodModel)}
        >
          {PERIOD_MODELS.map((model) => (
            <option key={model} value={model}>
              {model === "calendar"
                ? t("calendar")
                : model === "seasons"
                  ? t("seasons")
                  : t("custom")}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id("start")}>{t("startDate")}</Label>
        <Input
          id={id("start")}
          type="date"
          required
          value={values.startDate}
          onChange={(e) => set("startDate", e.target.value)}
          aria-describedby={id("start-hint")}
        />
        <p id={id("start-hint")} className="text-meta text-xs">
          {values.periodModel === "custom" ? t("startHintCustom") : t("startHint")}
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id("horizon")}>{t("quarterHorizon")}</Label>
        <Input
          id={id("horizon")}
          type="number"
          min={1}
          max={8}
          required
          value={values.quarterHorizon}
          onChange={(e) =>
            set("quarterHorizon", Math.min(8, Math.max(1, whole(e.target.value) ?? 1)))
          }
          aria-describedby={id("horizon-hint")}
        />
        <p id={id("horizon-hint")} className="text-meta text-xs">
          {t("quarterHorizonHint")}
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id("cost")}>{t("costPerQuarter")}</Label>
        <Input
          id={id("cost")}
          type="number"
          min={0}
          step={1000}
          value={values.costPerQuarter ?? ""}
          onChange={(e) => set("costPerQuarter", whole(e.target.value))}
          aria-describedby={id("cost-hint")}
        />
        <p id={id("cost-hint")} className="text-meta text-xs">
          {t("costHint")}
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id("deviation")}>{t("deviationPct")}</Label>
        <Input
          id={id("deviation")}
          type="number"
          min={1}
          max={100}
          required
          value={values.deviationPct}
          onChange={(e) =>
            set("deviationPct", Math.min(100, Math.max(1, whole(e.target.value) ?? 10)))
          }
          aria-describedby={id("deviation-hint")}
        />
        <p id={id("deviation-hint")} className="text-meta text-xs">
          {t("deviationHint")}
        </p>
      </div>
    </div>
  );
}
