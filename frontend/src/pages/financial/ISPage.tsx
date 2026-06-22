// 손익계산서 페이지 - 월별/연간 합계 P&L 구조 테이블
import { useEffect, useMemo, useState } from 'react';
import { apiClient } from '@/api/client';
import { Select, Spin, Table, Card, Row, Col, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';

interface Version {
  id: number;
  version_name: string;
  year: number;
  status: string;
}

interface ISRow {
  id: number;
  version_id: number;
  year: number;
  month: number;
  account: string;
  amount_usd: number;
}

/** P&L 계정 표시 순서와 소계 행 정의 */
const ACCOUNT_ORDER = [
  '매출액',
  '매출원가',
  '매출총이익',
  '판관비',
  '영업이익',
  '영업외손익',
  '이자비용',
  '세전이익',
  '법인세',
  '당기순이익',
];

const SUBTOTAL_ACCOUNTS = new Set(['매출총이익', '영업이익', '세전이익', '당기순이익']);
const PROFIT_ACCOUNTS = new Set(['매출액', '매출총이익', '영업이익', '세전이익', '당기순이익']);
const LOSS_ACCOUNTS = new Set(['매출원가', '판관비', '이자비용', '법인세']);

function formatUsd(value: number): string {
  return value.toLocaleString('en-US', { minimumFractionDigits: 2 });
}

export function ISPage() {
  const currentYear = dayjs().year();

  const [versions, setVersions] = useState<Version[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(null);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [data, setData] = useState<ISRow[]>([]);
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
    apiClient.get<ISRow[]>(`/financial/is/${selectedVersionId}`, { params: { year: selectedYear } })
      .then((res) => { if (!ignore) setData(res.data); })
      .catch(() => { if (!ignore) { message.error('손익계산서 데이터를 불러오지 못했습니다.'); setData([]); } })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [selectedVersionId, selectedYear]);

  /** 피벗: rows=accounts(ordered), columns=months+합계 */
  const { columns, dataSource } = useMemo(() => {
    const accounts = [...new Set(data.map((r) => r.account))].sort(
      (a, b) => ACCOUNT_ORDER.indexOf(a) - ACCOUNT_ORDER.indexOf(b),
    );

    const pivotData = accounts.map((account) => {
      const row: Record<string, unknown> = { account, isSubtotal: SUBTOTAL_ACCOUNTS.has(account) };
      let total = 0;
      for (let m = 1; m <= 12; m++) {
        const match = data.find((r) => r.account === account && r.month === m);
        const amt = match?.amount_usd ?? 0;
        row[`month_${m}`] = amt;
        total += amt;
      }
      row['total'] = total;
      return row;
    });

    const cols: ColumnsType<Record<string, unknown>> = [
      {
        title: '계정',
        dataIndex: 'account',
        key: 'account',
        fixed: 'left',
        width: 140,
        render: (text: string, record: Record<string, unknown>) => {
          const isSub = record['isSubtotal'];
          const isProfit = PROFIT_ACCOUNTS.has(text);
          const isLoss = LOSS_ACCOUNTS.has(text);
          const color = isProfit ? '#389e0d' : isLoss ? '#cf1322' : undefined;
          return (
            <span style={{ fontWeight: isSub ? 700 : 400, color }}>
              {text}
            </span>
          );
        },
      },
      ...Array.from({ length: 12 }, (_, i) => ({
        title: `${i + 1}월`,
        dataIndex: `month_${i + 1}`,
        key: `month_${i + 1}`,
        width: 120,
        align: 'right' as const,
        render: (val: number, record: Record<string, unknown>) => {
          const isSub = record['isSubtotal'];
          const style: React.CSSProperties = { fontWeight: isSub ? 700 : 400 };
          return <span style={style}>{val ? formatUsd(val) : '-'}</span>;
        },
      })),
      {
        title: '연간합계',
        dataIndex: 'total',
        key: 'total',
        width: 150,
        align: 'right' as const,
        render: (val: number, record: Record<string, unknown>) => {
          const isSub = record['isSubtotal'];
          return (
            <span style={{ fontWeight: isSub ? 700 : 400 }}>{val ? formatUsd(val) : '-'}</span>
          );
        },
      },
    ];

    return { columns: cols, dataSource: pivotData };
  }, [data]);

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
          <Table
            rowKey="account"
            columns={columns}
            dataSource={dataSource}
            pagination={false}
            scroll={{ x: 1800 }}
            size="small"
            loading={loading}
            bordered
          />
        )}
      </Card>
    </div>
  );
}
