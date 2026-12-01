# Add series: research brief

Purpose: input for mockups that redesign the Open Data Hub databrowser "Add series" panel (pick time series from a large station x data type matrix). Sources were fetched in the research session; items marked *(unverified)* come from search snippets or background knowledge, not from a page I read.

## 1. Patterns found

### 1.1 The target picker with scoped filters instead of a mandatory first step
Home Assistant's History panel (2026.9) merged picking into one **Sources** pane: you add floors, areas, devices, entities or labels, then narrow with filters for domain, device class and integration ("narrow a whole area down to just its motion sensors"). Filters persist between visits, and the pane docks on wide screens and becomes a pull-up sheet on narrow ones. History draws nothing until something is picked; Activity shows everything and is narrowed by filters alone. The 2025.11 target picker also shows how many entities a pick will affect.
- Frictions: removes the mandatory first filter (type and integration are optional narrowing, not a gate); a pick can be a whole area (bulk); counts tell you the size of a pick before you commit.
- Costs: the empty state needs real design, since nothing is shown until a pick. Mixed-level targets (area vs entity) need clear chips.
- Sources: https://www.home-assistant.io/blog/2026/09/02/release-20269/ , https://www.home-assistant.io/blog/2025/11/05/release-202511/

### 1.2 Metric-first, label-second narrowing (Grafana, Datadog)
Grafana's Prometheus builder chooses a metric from a searchable dropdown, then fetches the labels and values that apply to that metric. The Metrics explorer modal is a paginated list showing name, type and description, with options for regex search and searching descriptions. The code-mode Metrics browser narrows labels to the chosen metric, has a search box per list, and a validate action that reports "the number of matching series" before you run anything. Datadog's query editor scopes with a "from" box (tag values) and offers Split Graph by tag. Its Metrics Catalog has fuzzy metric search, tag search with wildcards, facets (type, category), and a side panel showing the number of hosts and unique tag values per metric, with a per-tag-key count column.
- Frictions: this is the "data type first, then pick stations" flow, with a live count of matching series. Counts per tag key give borders to a huge matrix.
- Costs: power-user mental model (metric, label, value); Grafana documents no page size or cap. Datadog hides metrics not reported in 24 hours from the query editor, a crude freshness rule.
- Sources: https://grafana.com/docs/grafana/latest/datasources/prometheus/query-editor/ , https://docs.datadoghq.com/metrics/explorer/ , https://docs.datadoghq.com/metrics/summary/

### 1.3 Entity aliases: rules instead of hand-picked rows (ThingsBoard)
A ThingsBoard widget's data source is an *entity alias* (single entity, entity list, name prefix, entity type, device or asset profile) plus a set of data keys. The chart shows those keys for every entity the alias resolves to.
- Frictions: "one data type across many stations" is one declaration (profile + key) instead of N rows; "all keys of one station" is a single-entity alias.
- Costs: indirection; the user must understand that a selection is a query that can grow. Good for dashboards, heavy for a quick "add to chart".
- Source: https://thingsboard.io/docs/user-guide/ui/aliases/

### 1.4 Map plus pollutant filter, then a detail card (OpenAQ, PurpleAir)
OpenAQ Explorer picks a pollutant (any, PM2.5, PM10, O3, NO2, SO2, CO), then providers, shows only locations that measure it, offers a "Show locations with no recent updates" toggle, and opens a detail panel on click. Location type is encoded in dot size. PurpleAir has a "Reporting or Modified Within" filter that hides sensors by recency, grey icons for offline sensors, a popup with date, time and current value, and lets you "click on other sensors to overlay data from multiple sensors" on one graph. The EEA viewers filter by country, station type and pollutant *(search snippets only; the live flow was not confirmed)*.
- Frictions: pollutant-first matches the data-type-first case; recency is a filter and a visual state, not a column nobody reads; map area is a natural bulk selector.
- Costs: the map alone does not scale to a list of series and cannot show many data types per station; stale stations are hidden by default, which can surprise.
- Sources: https://explore.openaq.org/getting-started , https://community.purpleair.com/t/purpleair-map-guide/90 , https://www.eea.europa.eu/themes/air/air-quality-index

### 1.5 Typed field panes with a search box and a check per field (Power BI, Tableau, Kibana Lens)
Power BI's Fields pane lists tables, expands to fields, shows a check mark when a table is in use, and a checkbox adds the field to the active or new visual. Tableau's Data pane splits dimensions from measures, searches as you type, and supports prefix scoping such as `D:name`. Kibana Lens lists fields as "Available" versus "Empty" and lets you drag them (keyboard alternative: Tab, Space, arrows).
- Frictions: a two-level list (group, then leaf) with search; "empty" fields are separated from usable ones, a precedent for separating stale series.
- Costs: these tools assume a modeled schema of tens of fields, not 100k rows; Lens's own docs admit empty-field heuristics are imprecise on sparse data.
- Sources: https://learn.microsoft.com/en-us/power-bi/create-reports/service-the-report-editor-take-a-tour , https://help.tableau.com/current/pro/desktop/en-us/datafields_understanddatawindow.htm , https://www.elastic.co/docs/explore-analyze/visualize/lens

### 1.6 Generic guidance
- **Tri-state selection:** the ARIA checkbox pattern defines `aria-checked="mixed"` for a parent whose children are partly checked; clicking the parent checks or clears all. Carbon's data table gives the header checkbox three states and shows a batch-action bar when anything is selected, disabling per-row actions. Carbon warns that "expand all" negates the benefit of expandable rows. Sources: https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/ , https://carbondesignsystem.com/components/data-table/usage/
- **Trees:** the APG tree pattern gives Right/Left to open/close, Space to toggle selection, Shift+arrows to range-select, Ctrl+A for all, type-ahead (recommended above 7 root nodes), and `aria-multiselectable`. It does not itself describe checkbox trees or mixed state. https://www.w3.org/WAI/ARIA/apg/patterns/treeview/
- **Facets:** Baymard's testing found shoppers want to select more than one value per facet, and recommends result counts next to options and disabling options that lead to zero results (secondhand through https://docs.tweakwise.com/docs/best-practises-filtering ; the primary reports are paywalled). https://baymard.com/blog/ecommerce-filter-ui
- **Grouped type-ahead:** Baymard: scoped suggestions need a distinct style (indent, italics, colour) or they are overlooked; keep suggestion lists to about 10 on desktop; avoid inline scrollbars. https://baymard.com/blog/autocomplete-design
- **Wizards:** NN/g: wizards fit novice or infrequent, strictly sequential tasks; costs are rigid order, lost context, hard comparison, extra clicks. Our task is frequent and non-sequential, which argues against a wizard. https://www.nngroup.com/articles/wizards/
- **Checkboxes:** GOV.UK: group related checkboxes in a `fieldset` with a `legend`; keep hints short because screen readers repeat them. https://design-system.service.gov.uk/components/checkboxes/
- **Freshness:** practitioner guidance (Power BI, Qualtrics, Databricks threads) says show the timestamp *of the data*, not of the last refresh, say what the timestamp means, and colour-code staleness with a threshold defined per dataset. A refresh time can hide a dead source. https://learn.microsoft.com/en-gb/power-bi/explore-reports/end-user-fresh , https://www.qualtrics.com/support/vocalize/dashboard-data-freshness/

Not verified (pages did not describe the relevant UI): InfluxDB Data Explorer filter cards, Node-RED dashboards, Meteoblue, sensor.community, Grafana Explore multi-query. Do not cite them.

## 2. Candidate interaction models

| | A. Faceted search, grouped results | B. Two-pane browser (stations / data types) | C. Stepped wizard, two entry points | D. Tree with tri-state checkboxes |
|---|---|---|---|---|
| Idea | One search box + optional filter chips; results grouped by station or by data type; selection tray | Left: pick stations (list or map); right: their data types, with counts | Step 1 choose "by station" or "by data type"; step 2 pick; step 3 confirm and "Add to" | Station > data type (or reverse) tree, group checkbox is tri-state |
| Mandatory first filter | No | No | Yes, the entry choice | No |
| Both use cases | Yes, via a grouping switch | Station first is natural; data type first needs a mirrored mode | Yes, but via two paths | Via a root-axis switch |
| Bulk select | Group header checkbox; "select all N shown" | Whole pane column selection; strong for matrix cross-picks | Weak (per step) | Strongest (tri-state parent) |
| Shows freshness per row | Yes | Yes | Yes | Cramped at depth |
| Large data | Needs capped groups and counts | Two short lists scale well | Fine | Poor: expanding thousands of nodes; virtualisation needed |
| Narrow screens | Good (single column) | Poor (two panes), collapses to stepped | Good | OK |
| Precedent | Datadog catalog, OpenAQ, HA Sources | Power BI Fields + canvas, Grafana label picker | NN/g says avoid for frequent tasks | Carbon header tri-state, APG tree |
| Main risk | Long result lists if groups not capped | Hidden coupling between panes | Re-creates the confusing first step | Keyboard and screen-reader cost; deep expansion |

Recommended: **A as the base, with D's tri-state only on group headers (not a full tree), and B's two-axis idea as the switchable grouping.** Reject C.

## 3. Recommendations

**Result grouping.** One search box (matches name, code, place, data type) and an always-visible segmented control "Group by: Stations | Data types". Station-first lists stations as groups with their series as child rows; data-type-first lists data types (NO2, free parking slots) as groups with stations as child rows, across all station types. Optional filter chips (station type, provider, map area, freshness) narrow results; none is required. Persist grouping and filters in the URL, per the project's shareable-view rule.

**Row content.** Primary line: station name (or data type name, depending on the grouping) with code in muted text. Second line: data type or station, unit, provider, station type. Right side: last value with unit, last timestamp as relative time with the absolute time in a tooltip, and a freshness badge. Define the badge from the data's own timestamp (not from a crawl time), with a threshold relative to the series' expected interval (for example fresh within 2 intervals, delayed within 10, stale beyond), and always pair colour with a word or icon. Stale rows stay selectable but sit dimmed, with a "Hide stale" filter rather than silent removal (contrast Datadog's 24-hour cut-off). Optional sparkline is a later addition.

**Bulk selection.** Each group header carries a tri-state checkbox: checked, mixed or unchecked, with the visible count ("3 of 12 selected"). In station grouping the header selects "all data types of this station"; in data-type grouping it selects "this data type at all shown stations". A toolbar row offers "Select all N matching" only after the user opts in, with a hard cap and a message naming it. A sticky selection tray shows the chosen count, a unit breakdown, removable chips, and the "Add to" control (the chart of its unit, or a new chart). Selected items stay selected when the grouping or filters change. Selecting across two units must resolve to one chart per unit, shown before commit.

**Borders on the matrix.** Collapsed groups by default, each with name, count of series, and the freshest and stalest status summary. Expanding shows the first 10 to 20 rows, then "Show N more" in steps (never an "expand all"; cf. Carbon). Cap total rendered rows, virtualise beyond that, and show counts on every filter chip (zero-result chips disabled, per Baymard). Show the live total ("1,284 series match") before the user acts, as Grafana's validate does.

**Empty and too-many states.** Opening state: no distribution gate; show a short prompt, the two grouping choices, and the most useful starting points (recently viewed, stations on the current map area), not the full matrix. Too many (above a threshold such as 500): do not list; show group-level counts only (by station type or by data type) with "Narrow by..." suggestions and the search box focused. No results: say which filter excluded everything, offer a one-click "remove filter" per active chip, and a "include stale" toggle if stale rows were hidden. Error and loading states keep the tray intact.

**Accessibility.** Use a combobox plus listbox for type-ahead, or a grid/list of `role="checkbox"` rows inside `role="group"` sections, each group labelled by its header (GOV.UK fieldset/legend, ARIA group). Group checkbox uses `aria-checked="mixed"`. Space toggles, arrow keys move, Right/Left expand and collapse a group (APG tree keys), Shift+arrows select ranges, Ctrl+A selects the visible group. Announce selection counts and result-count changes through a polite live region. Freshness must not rely on colour. Keep hint text short. Selection tray must be reachable by a single shortcut and a landmark. On narrow screens the panel becomes a bottom sheet (HA's pull-up sheet is the precedent).

## Open questions for the mockups
- What is the per-series expected update interval, so the freshness thresholds can be real rather than fixed?
- Does the API return last value and timestamp in the list call, or does it need a second request?
- Should map area be a filter chip in this panel, or a handoff from the main map?
