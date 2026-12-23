import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { money } from './calculations';
const COLORS = ['#7952d9', '#b6a0e8', '#7b8595', '#c96969'];
const axis = { fontSize: 11, fill: '#636366' };
const shortMoney = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value / 100);

export function RevenueChart({ data }) {
  return (
    <div
      role="img"
      aria-label={
        'Daily delivered revenue, total ' +
        money(data.reduce((sum, d) => sum + d.revenue, 0))
      }
      className="h-[230px] min-w-0"
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        minWidth={0}
        initialDimension={{ width: 480, height: 230 }}
      >
        <AreaChart
          data={data}
          margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
          accessibilityLayer
        >
          <CartesianGrid vertical={false} stroke="#eeeef0" />
          <XAxis
            dataKey="date"
            tick={axis}
            tickFormatter={(v) => v.slice(5)}
            minTickGap={35}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={axis}
            tickFormatter={shortMoney}
            width={56}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip formatter={(value) => [money(value), 'Revenue']} />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#7952d9"
            fill="#f1ecfc"
            strokeWidth={2}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
export function DistributionChart({ data, label = 'orders' }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  return (
    <div>
      <div
        className="relative h-[180px]"
        role="img"
        aria-label={data.map((d) => d.name + ': ' + d.value).join(', ')}
      >
        {total ? (
          <ResponsiveContainer
        width="100%"
        height="100%"
        minWidth={0}
        initialDimension={{ width: 480, height: 230 }}
      >
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={78}
                paddingAngle={2}
                isAnimationActive={false}
              >
                {data.map((d, i) => (
                  <Cell key={d.name} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <p className="pt-4 text-center text-ink-secondary">
            No {label} in this period
          </p>
        )}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <strong className="text-[26px] tabular-nums">
            {total.toLocaleString()}
          </strong>
          <span className="text-[12px] text-ink-secondary">{label}</span>
        </div>
      </div>
      <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[12px]">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-sm"
              style={{ background: COLORS[i % COLORS.length] }}
              aria-hidden="true"
            />
            {d.name} <strong>{d.value.toLocaleString()}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
export function BarsChart({ data, currency = false, horizontal = false }) {
  return (
    <div
      className="h-[230px] min-w-0"
      role="img"
      aria-label={
        data.length
          ? data
              .map((d) => d.name + ': ' + (currency ? money(d.value) : d.value))
              .join(', ')
          : 'No data in this period'
      }
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        minWidth={0}
        initialDimension={{ width: 480, height: 230 }}
      >
        <BarChart
          data={data}
          layout={horizontal ? 'vertical' : 'horizontal'}
          margin={{ top: 8, right: 10, left: 0, bottom: 0 }}
          accessibilityLayer
        >
          <CartesianGrid vertical={false} stroke="#eeeef0" />
          <XAxis
            type={horizontal ? 'number' : 'category'}
            dataKey={horizontal ? undefined : 'name'}
            tick={axis}
            tickFormatter={horizontal && currency ? shortMoney : undefined}
            minTickGap={30}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            type={horizontal ? 'category' : 'number'}
            dataKey={horizontal ? 'name' : undefined}
            tick={axis}
            width={horizontal ? 108 : 40}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value) => [
              currency ? money(value) : value,
              currency ? 'Revenue' : 'Orders',
            ]}
          />
          <Bar
            dataKey="value"
            fill="#9575dc"
            radius={[3, 3, 3, 3]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
