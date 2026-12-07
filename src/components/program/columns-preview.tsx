import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateDa } from "@/core/dates";
import type { Period } from "@/modules/programs/periods";
import { formatPeriodLabel } from "./period-label";

/**
 * The roadmap's columns as the settings lay them out today: quarters near
 * at hand, half-years further out. The board itself arrives with the
 * business goals and features; this shows the frame it will sit in.
 */
export async function ColumnsPreview({ columns }: { columns: Period[] }) {
  const t = await getTranslations("programs.columns");
  const periods = await getTranslations("programs.periods");
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("body")}</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="flex gap-2 overflow-x-auto pb-1">
          {columns.map((c) => (
            <li
              key={c.index}
              className={
                c.span === 2
                  ? "border-border bg-muted/40 min-w-44 shrink-0 rounded-lg border border-dashed p-3"
                  : "border-border bg-card min-w-32 shrink-0 rounded-lg border p-3"
              }
            >
              <p className="text-sm font-semibold">{formatPeriodLabel(periods, c.label)}</p>
              <p className="text-meta mt-0.5 text-xs">
                {t("range", { start: formatDateDa(c.start), end: formatDateDa(c.end) })}
              </p>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
