import type { ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatMoneyCompact, formatMonth } from '@/utils/format';

export const CHART_COLORS = ['#D7195B', '#36317a', '#F16B96', '#9d9ac8', '#16a36a'];

export function ChartCard({ title, description, children, action, className }: { title: string; description?: ReactNode; children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader><div><CardTitle>{title}</CardTitle>{description && <CardDescription>{description}</CardDescription>}</div>{action}</CardHeader>
      <CardContent><div className="h-64 w-full">{children}</div></CardContent>
    </Card>
  );
}

type Fmt = 'money' | 'percent' | 'number';
const fmt = (f: Fmt) => (v: number) => (f === 'money' ? formatMoneyCompact(v) : f === 'percent' ? `${Math.round(v * 100)}%` : String(v));

const axis = { stroke: '#9d9ac8', fontSize: 11, tickLine: false, axisLine: false } as const;

export function TrendLine<T extends object>({ data, xKey, series, format = 'number', monthAxis = true }: { data: T[]; xKey: Extract<keyof T, string>; series: { key: Extract<keyof T, string>; label: string }[]; format?: Fmt; monthAxis?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid stroke="#e5e4ef" vertical={false} />
        <XAxis dataKey={xKey as string} {...axis} tickFormatter={monthAxis ? formatMonth : undefined} />
        <YAxis {...axis} tickFormatter={fmt(format)} width={56} />
        <Tooltip formatter={(v) => fmt(format)(Number(v))} labelFormatter={(l) => (monthAxis ? formatMonth(String(l)) : String(l))} contentStyle={{ borderRadius: 12, borderColor: '#e5e4ef' }} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s, i) => <Line key={s.key} type="monotone" dataKey={s.key as string} name={s.label} stroke={CHART_COLORS[i]} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />)}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function Bars<T extends object>({ data, xKey, series, format = 'number', monthAxis = false, layout = 'horizontal' }: { data: T[]; xKey: Extract<keyof T, string>; series: { key: Extract<keyof T, string>; label: string }[]; format?: Fmt; monthAxis?: boolean; layout?: 'horizontal' | 'vertical' }) {
  const vertical = layout === 'vertical';
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout={vertical ? 'vertical' : 'horizontal'} margin={{ top: 8, right: 8, left: vertical ? 8 : -8, bottom: 0 }}>
        <CartesianGrid stroke="#e5e4ef" vertical={vertical} horizontal={!vertical} />
        {vertical ? (
          <>
            <XAxis type="number" {...axis} tickFormatter={fmt(format)} />
            <YAxis type="category" dataKey={xKey as string} {...axis} width={130} tickFormatter={(v: string) => (v.length > 18 ? `${v.slice(0, 17)}…` : v)} />
          </>
        ) : (
          <>
            <XAxis dataKey={xKey as string} {...axis} tickFormatter={monthAxis ? formatMonth : (v: string) => (String(v).length > 12 ? `${String(v).slice(0, 11)}…` : v)} />
            <YAxis {...axis} tickFormatter={fmt(format)} width={56} />
          </>
        )}
        <Tooltip formatter={(v) => fmt(format)(Number(v))} labelFormatter={(l) => (monthAxis ? formatMonth(String(l)) : String(l))} contentStyle={{ borderRadius: 12, borderColor: '#e5e4ef' }} cursor={{ fill: '#f1f0f9' }} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s, i) => <Bar key={s.key} dataKey={s.key as string} name={s.label} fill={CHART_COLORS[i]} radius={vertical ? [0, 6, 6, 0] : [6, 6, 0, 0]} maxBarSize={36} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}
