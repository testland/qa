const AGGREGATES = {
  Sum: 'sum',
  Average: 'mean',
  Median: 'median',
  Count: 'count',
  'Distinct count': 'distinct-count',
};

const GRAINS = {
  Day: 'yearmonthdate',
  Week: 'yearweek',
  Month: 'yearmonth',
  Quarter: 'yearquarter',
};

// How series split by colour are laid out.
const DISPLAYS = {
  Stacked: 'zero',
  'Percent of total': 'normalized',
  Grouped: null,
};

export const OPTIONS = {
  marks: ['bar', 'line', 'area'],
  aggregates: Object.keys(AGGREGATES),
  grains: Object.keys(GRAINS),
  displays: Object.keys(DISPLAYS),
};

export function specFromQuery({ mark = 'bar', x, grain = 'Month', y, aggregate = 'Sum', color, display = 'Stacked', title, values }) {
  const spec = {
    $schema: 'https://vega.github.io/schema/vega-lite/v6.json',
    ...(title ? { title } : {}),
    data: { values },
    mark: { type: mark, tooltip: true },
    encoding: {
      x: { field: x, timeUnit: GRAINS[grain], type: 'ordinal', title: grain },
      y: aggregate === 'Count'
        ? { aggregate: 'count', type: 'quantitative', title: 'Count' }
        : { field: y, aggregate: AGGREGATES[aggregate], type: 'quantitative', title: `${aggregate} of ${y}` },
    },
  };
  if (color) {
    spec.encoding.color = { field: color, type: 'nominal' };
    if (DISPLAYS[display] === null) spec.encoding.xOffset = { field: color };
    else spec.encoding.y.stack = DISPLAYS[display];
  }
  return spec;
}
