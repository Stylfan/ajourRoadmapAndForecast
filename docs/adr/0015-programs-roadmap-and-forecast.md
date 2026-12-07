# ADR 0015: Programs — a roadmap in periods and a forecast from delivery

Status: accepted (fork: Stylfan/ajourRoadmapAndForecast) · Date: 2026-11-09

## Context

Ajour plans small projects: tasks with a start and an end date, milestones
on a date, a weekly status. Large programmes are planned differently. A
steering group sees a roadmap in quarters near at hand and half-years
further out, cards with a size rather than dates, and a forecast of when
each milestone is reached, worked out from what the team has actually
delivered. The model this fork follows is the one a real programme runs
in a spreadsheet today: points delivered per quarter, the team's capacity
that quarter, a capacity-adjusted velocity in three tempi (the average of
the three lowest of the last five quarters, of all five, of the three
highest), and milestones as cumulative scope thresholds.

## The decision

A second project type, **program**, next to the existing project. A
small project works exactly as before. A program gets its own pages and
its own tables; it shares the workspace, the people, the audit log, RLS
and share links with projects, and nothing else.

What a program is made of:

- **Settings**: a period model, a start, how many quarters are shown as
  quarters before the roadmap switches to half-years, a cost per quarter
  for the price of a forecast, and the deviation (default 10 %) at which
  a goal's breakdown is flagged.
- **Period models**, chosen per program: the calendar year (Q1–Q4 from
  1 January, half-years January and July), the seasons (autumn from
  1 September, winter, spring, summer; half-years March and September),
  or a start date of the program's own choosing with quarters of three
  calendar months from it. A period is addressed by its quarter index
  from the program's first quarter; a half-year is two aligned quarters.
- **Sizes**: two tables per program, one for features (XS–XL, default
  20/40/60/100/150 points) and one for business goals ("forretningsmål",
  XS–XXL, default 100/150/250/400/600/1000). A card picks a size and may
  override its points.
- **Milestones** numbered in order (M1, M2, …). They build on each other:
  a milestone's scope is everything planned for it and for every
  milestone before it. The scope is computed from the goals and can be
  overridden by hand, for instance before every goal is written down.
- **Business goals and features** (slice 2): a feature belongs to a
  goal, a goal to a milestone. A missing link is a warning to the
  manager, not an error. The forecast takes a goal's estimate, never the
  goal plus its features: the features are the goal broken down. Done is
  the closed features with their own points. When a goal's features sum
  to 10 % or more above or below its estimate, the goal carries a warning
  — it may be a deliberate buffer, so it never blocks.
- **The quarter ledger** (slice 3): capacity in per cent and a number per
  quarter — delivered for a quarter that has ended, planned for one that
  has not — computed, overridable and resettable.

The words in the UI are Danish and plain: "forretningsmål", not epic.

## Trade-offs accepted

- **The product principles bend, on purpose.** Ajour is for two to ten
  people, has seven concepts and deliberately builds no resource
  management. A program adds concepts (goal, feature, period, size) and a
  light form of capacity planning (a percentage per quarter, not people).
  This fork accepts that for the program type only; the small project
  keeps every principle it had.
- **Separate tables instead of reusing milestones and tasks.** Program
  milestones have no date (the forecast gives them one) and cards have no
  start and end; forcing them into the existing tables would make every
  existing query and flow handle two meanings. The price is a second set
  of tables and pages to keep secure, each with RLS, an audit trigger and
  an isolation test like every other table.
- **No AI in the first slices.** The arithmetic is deterministic and
  lives in `modules/programs`; the model may later write the summary, as
  it does for Skred, never the numbers.
- **Upstream may never want this.** The change is kept in its own module
  and pages so the small-project product can still be merged from
  upstream with few conflicts.
