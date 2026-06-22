// 매출 계획 vs 실적 월별 비교 페이지
import { useState, useEffect } from 'react';
import { Table, Select, Space, Spin, Empty, Typography, Tag } from 'antd';
import { apiClient } from '@/api/client';

const { Title } = Typography;

interface Version {
  id: number;
  version_name: string;
}

interface SalesComparisonRow {
  month: number;
  plan_qty: number;
  act_qty: number;
  plan_amount: number;
  act_amount: number;
  qty_variance: number;
  amount_variance: number;
}

function VarianceTag({ value }: { value: number }) {
  if (value === 0) return <span>-</span>;
  const color = value >= 0 ? 'green' : 'red';
  const sign = value > 0 ? '+' : '';
  return <Tag color={color}>{sign}{value.toLocaleString(undefined, { maximumFractionDigits: 0 })}</Tag>;
}

export function SalesComparison() {
  const [versions, setVersions] = useState<Version[]>([]);
  const [versionId, setVersionId] = useState<number | null>(null);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [data, setData] = useState<SalesComparisonRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiClient.get<Version[]>('/versions').then((res) => {
      setVersions(res.data);
      if (res.data.length > 0) setVersionId(res.data[0].id);
    });
  }, []);

  useEffect(() => {
    if (!versionId) return;
    let ignore = false;
    setLoading(true);
    apiClient.get<SalesComparisonRow[]>('/actuals/comparison/sales', {
      params: { version_id: versionId, year },
    })
      .then((res) => { if (!ignore) setData(res.data); })
      .catch(() => { if (!ignore) setData([]); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [versionId, year]);

  const fmt = (v: number, decimals = 0) =>
    v.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  const columns = [
    { title: '월', dataIndex: 'month', width: 60, render: (v: number) => `${v}월` },
    {
      title: '수량 (EA)',
      children: [
        { title: '계획', dataIndex: 'plan_qty', width: 100, align: 'right' as const, render: (v: number) => fmt(v) },
        { title: '실적', dataIndex: 'act_qty', width: 100, align: 'right' as const, render: (v: number) => fmt(v) },
        {
          title: '차이', dataIndex: 'qty_variance', width: 110, align: 'right' as const,
          render: (v: number) => <VarianceTag value={v} />,
        },
      ],
    },
    {
      title: '금액 (USD)',
      children: [
        {
          title: '계획', dataIndex: 'plan_amount', width: 120, align: 'right' as const,
          render: (v: number) => fmt(v, 0),
        },
        {
          title: '실적', dataIndex: 'act_amount', width: 120, align: 'right' as const,
          render: (v: number) => fmt(v, 0),
        },
        {
          title: '차이', dataIndex: 'amount_variance', width: 120, align: 'right' as const,
          render: (v: number) => <VarianceTag value={v} />,
        },
      ],
    },
  ];

  const yearOptions = Array.from({ length: 5 }, (_, i) => {
    const y = new Date().getFullYear() - 2 + i;
    return { label: `${y}년`, value: y };
  });

  const hasData = data.some(
    (r) => r.plan_qty > 0 || r.plan_amount > 0 || r.act_qty > 0 || r.act_amount > 0,
  );

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>매출 계획 vs 실적</Title>
      <Space style={{ marginBottom: 16 }} wrap>
        <Select
          style={{ width: 200 }} placeholder="버전 선택"
          value={versionId ?? undefined} onChange={setVersionId}
          options={versions.map((v) => ({ label: v.version_name, value: v.id }))}
        />
        <Select style={{ width: 120 }} value={year} onChange={setYear} options={yearOptions} />
      </Space>
      <Spin spinning={loading}>
        {!hasData && !loading ? (
          <Empty description="조회된 데이터가 없습니다." />
        ) : (
          <Table
            rowKey="month"
            columns={columns}
            dataSource={data}
            pagination={false}
            size="small"
            bordered
            scroll={{ x: 740 }}
            summary={(rows) => {
              const totals = rows.reduce(
                (acc, r) => ({
                  plan_qty: acc.plan_qty + r.plan_qty,
                  act_qty: acc.act_qty + r.act_qty,
                  plan_amount: acc.plan_amount + r.plan_amount,
                  act_amount: acc.act_amount + r.act_amount,
                }),
                { plan_qty: 0, act_qty: 0, plan_amount: 0, act_amount: 0 },
              );
              return (
                <Table.Summary.Row style={{ fontWeight: 600 }}>
                  <Table.Summary.Cell index={0}>합계</Table.Summary.Cell>
                  <Table.Summary.Cell index={1} align="right">{fmt(totals.plan_qty)}</Table.Summary.Cell>
                  <Table.Summary.Cell index={2} align="right">{fmt(totals.act_qty)}</Table.Summary.Cell>
                  <Table.Summary.Cell index={3} align="right">
                    <VarianceTag value={totals.act_qty - totals.plan_qty} />
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={4} align="right">{fmt(totals.plan_amount)}</Table.Summary.Cell>
                  <Table.Summary.Cell index={5} align="right">{fmt(totals.act_amount)}</Table.Summary.Cell>
                  <Table.Summary.Cell index={6} align="right">
                    <VarianceTag value={totals.act_amount - totals.plan_amount} />
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              );
            }}
          />
        )}
      </Spin>
    </div>
  );
}
