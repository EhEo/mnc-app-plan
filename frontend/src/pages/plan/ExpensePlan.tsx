// 비용계획 페이지 - COGS/SGA/NonOp 탭별 월별 피벗 테이블
import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/api/client';
import { Select, Spin, Tabs, Table, Card, Row, Col } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';

interface Version {
  id: number;
  version_name: string;
  year: number;
  status: string;
}

interface ExpensePlanRow {
  id: number;
  version_id: number;
  category: string;
  account: string;
  year: number;
  month: number;
  amount_usd: number;
  source: string;
}

type ExpenseCategory = 'COGS' | 'SGA' | 'NonOp';

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  COGS: '매출원가 (COGS)',
  SGA: '판매관리비 (SGA)',
  NonOp: '영업외 (NonOp)',
};

const CATEGORY_TAB_KEYS: ExpenseCategory[] = ['COGS', 'SGA', 'NonOp'];

function formatUsd(value: number): string {
  return value.toLocaleString('en-US', { minimumFractionDigits: 2 });
}

export function ExpensePlan() {
  const currentYear = dayjs().year();

  const [versions, setVersions] = useState<Version[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(null);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [data, setData] = useState<ExpensePlanRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiClient.get<Version[]>('/versions', { params: { year: selectedYear } }).then((res) => {
      const list = res.data;
      setVersions(list);
      const approved = list.find((v) => v.status === 'approved');
      setSelectedVersionId(approved?.id ?? list[0]?.id ?? null);
    });
  }, [selectedYear]);

  const fetchData = useCallback(async () => {
    if (!selectedVersionId) return;
    setLoading(true);
    try {
      const results = await Promise.all(
        CATEGORY_TAB_KEYS.map((cat) =>
          apiClient
            .get<ExpensePlanRow[]>(`/plans/expense/${selectedVersionId}`, { params: { category: cat } })
            .then((res) => res.data),
        ),
      );
      setData(results.flat());
    } finally {
      setLoading(false);
    }
  }, [selectedVersionId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function buildTabData(category: ExpenseCategory) {
    const filtered = data.filter((r) => r.category === category);
    const accounts = [...new Set(filtered.map((r) => r.account))];

    const pivotData = accounts.map((account) => {
      const row: Record<string, unknown> = { account };
      let total = 0;
      for (let m = 1; m <= 12; m++) {
        const match = filtered.find((r) => r.account === account && r.month === m);
        const amt = match?.amount_usd ?? 0;
        row[`month_${m}`] = amt;
        total += amt;
      }
      row['total'] = total;
      return row;
    });

    const cols: ColumnsType<Record<string, unknown>> = [
      { title: '계정', dataIndex: 'account', key: 'account', fixed: 'left', width: 140 },
      ...Array.from({ length: 12 }, (_, i) => ({
        title: `${i + 1}월`,
        dataIndex: `month_${i + 1}`,
        key: `month_${i + 1}`,
        width: 120,
        align: 'right' as const,
        render: (val: number) => (val ? formatUsd(val) : '-'),
      })),
      {
        title: '합계',
        dataIndex: 'total',
        key: 'total',
        width: 140,
        align: 'right' as const,
        render: (val: number) => (val ? formatUsd(val) : '-'),
      },
    ];

    return { columns: cols, dataSource: pivotData };
  }

  const renderTab = (category: ExpenseCategory) => {
    const { columns, dataSource } = buildTabData(category);
    return (
      <Table
        rowKey="account"
        columns={columns}
        dataSource={dataSource}
        pagination={false}
        scroll={{ x: 1700 }}
        size="small"
        loading={loading}
      />
    );
  };

  const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  return (
    <div style={{ padding: 24 }}>
      <Card>
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col>
            <span style={{ marginRight: 8 }}>연도:</span>
            <Select
              value={selectedYear}
              onChange={setSelectedYear}
              style={{ width: 120 }}
              options={yearOptions.map((y) => ({ label: `${y}년`, value: y }))}
            />
          </Col>
          <Col>
            <span style={{ marginRight: 8 }}>버전:</span>
            <Select
              value={selectedVersionId}
              onChange={setSelectedVersionId}
              style={{ width: 200 }}
              placeholder="버전 선택"
              options={versions.map((v) => ({
                label: `${v.version_name} (${v.status})`,
                value: v.id,
              }))}
            />
          </Col>
        </Row>

        {!selectedVersionId ? (
          <Spin tip="버전을 선택하세요" />
        ) : (
          <Tabs
            items={CATEGORY_TAB_KEYS.map((cat) => ({
              key: cat,
              label: CATEGORY_LABELS[cat],
              children: renderTab(cat),
            }))}
          />
        )}
      </Card>
    </div>
  );
}
