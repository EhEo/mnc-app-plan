// 현금흐름표 페이지 - 영업/투자/재무 탭별 월별 피벗 테이블
import { useEffect, useState } from 'react';
import { apiClient } from '@/api/client';
import { Select, Spin, Tabs, Table, Card, Row, Col, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';

interface Version {
  id: number;
  version_name: string;
  year: number;
  status: string;
}

interface CFRow {
  id: number;
  version_id: number;
  year: number;
  month: number;
  category: string;
  account: string;
  amount_usd: number;
}

type CFCategory = 'operating' | 'investing' | 'financing';

const CATEGORY_LABELS: Record<CFCategory, string> = {
  operating: '영업현금흐름',
  investing: '투자현금흐름',
  financing: '재무현금흐름',
};

const CATEGORY_TAB_KEYS: CFCategory[] = ['operating', 'investing', 'financing'];

function formatUsd(value: number): string {
  return value.toLocaleString('en-US', { minimumFractionDigits: 2 });
}

export function CFPage() {
  const currentYear = dayjs().year();

  const [versions, setVersions] = useState<Version[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(null);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [data, setData] = useState<CFRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiClient.get<Version[]>('/versions', { params: { year: selectedYear } }).then((res) => {
      const list = res.data;
      setVersions(list);
      const approved = list.find((v) => v.status === 'approved');
      setSelectedVersionId(approved?.id ?? list[0]?.id ?? null);
    }).catch(() => message.error('버전 목록을 불러오지 못했습니다.'));
  }, [selectedYear]);

  useEffect(() => {
    if (!selectedVersionId) return;
    let ignore = false;
    setLoading(true);
    apiClient.get<CFRow[]>(`/financial/cf/${selectedVersionId}`, { params: { year: selectedYear } })
      .then((res) => { if (!ignore) setData(res.data); })
      .catch(() => { if (!ignore) { message.error('현금흐름표 데이터를 불러오지 못했습니다.'); setData([]); } })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [selectedVersionId, selectedYear]);

  function buildTabContent(category: CFCategory) {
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

    const columns: ColumnsType<Record<string, unknown>> = [
      { title: '계정', dataIndex: 'account', key: 'account', fixed: 'left', width: 160 },
      ...Array.from({ length: 12 }, (_, i) => ({
        title: `${i + 1}월`,
        dataIndex: `month_${i + 1}`,
        key: `month_${i + 1}`,
        width: 120,
        align: 'right' as const,
        render: (val: number) => {
          if (!val) return '-';
          const color = val < 0 ? '#cf1322' : undefined;
          return <span style={{ color }}>{formatUsd(val)}</span>;
        },
      })),
      {
        title: '합계',
        dataIndex: 'total',
        key: 'total',
        width: 140,
        align: 'right' as const,
        render: (val: number) => {
          if (!val) return '-';
          const color = val < 0 ? '#cf1322' : undefined;
          return <span style={{ color, fontWeight: 700 }}>{formatUsd(val)}</span>;
        },
      },
    ];

    return (
      <Table
        rowKey="account"
        columns={columns}
        dataSource={pivotData}
        pagination={false}
        scroll={{ x: 1700 }}
        size="small"
        loading={loading}
      />
    );
  }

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
              children: buildTabContent(cat),
            }))}
          />
        )}
      </Card>
    </div>
  );
}
