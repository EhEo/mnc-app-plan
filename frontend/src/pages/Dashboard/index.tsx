// 대시보드 페이지 - 버전 선택, 통계 카드, 최신 버전 목록
import { useEffect, useState } from 'react';
import { apiClient } from '@/api/client';
import { StatisticCard } from '@ant-design/pro-components';
import { Row, Col, Card, Select, Spin, Button, Tag, List, message } from 'antd';
import { DollarOutlined, ShoppingOutlined, PlusOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';

interface Version {
  id: number;
  version_name: string;
  year: number;
  status: string;
  created_at?: string;
}

interface DashboardSummary {
  version_id: number;
  total_sales_usd: number;
  total_qty: number;
  total_cost_usd: number;
  operating_profit_usd: number;
}

function formatUsd(value: number): string {
  return value.toLocaleString('en-US', { minimumFractionDigits: 2 });
}

const STATUS_COLOR: Record<string, string> = {
  draft: 'blue',
  review: 'orange',
  approved: 'green',
  locked: 'red',
};

export function Dashboard() {
  const navigate = useNavigate();
  const currentYear = dayjs().year();

  const [versions, setVersions] = useState<Version[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiClient.get<Version[]>('/versions', { params: { year: currentYear } }).then((res) => {
      const list = res.data;
      setVersions(list);
      const approved = list.find((v) => v.status === 'approved');
      const latest = list[0]?.id ?? null;
      setSelectedVersionId(approved?.id ?? latest);
    }).catch(() => message.error('버전 목록을 불러오지 못했습니다.'));
  }, [currentYear]);

  useEffect(() => {
    if (!selectedVersionId) return;
    let ignore = false;
    setLoading(true);
    apiClient
      .get<{ success: boolean; data: DashboardSummary }>('/dashboard/summary', {
        params: { version_id: selectedVersionId },
      })
      .then((res) => { if (!ignore) setSummary(res.data.data); })
      .catch(() => { if (!ignore) setSummary(null); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [selectedVersionId]);

  const recentVersions = versions.slice(0, 5);

  return (
    <div style={{ padding: 24 }}>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col>
          <span style={{ marginRight: 8 }}>버전:</span>
          <Select
            value={selectedVersionId}
            onChange={setSelectedVersionId}
            style={{ width: 240 }}
            placeholder="버전 선택"
            options={versions.map((v) => ({
              label: `${v.version_name} (${v.status})`,
              value: v.id,
            }))}
          />
        </Col>
      </Row>

      <Spin spinning={loading}>
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={12} lg={6}>
            <StatisticCard
              title="총매출"
              statistic={{
                value: summary?.total_sales_usd ?? 0,
                prefix: '$',
                description: summary ? formatUsd(summary.total_sales_usd) : '데이터 없음',
                icon: <DollarOutlined style={{ fontSize: 24, color: '#389e0d' }} />,
              }}
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <StatisticCard
              title="총수량"
              statistic={{
                value: summary?.total_qty ?? 0,
                suffix: 'EA',
                description: summary ? `${summary.total_qty.toLocaleString()} EA` : '데이터 없음',
                icon: <ShoppingOutlined style={{ fontSize: 24, color: '#1890ff' }} />,
              }}
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <StatisticCard
              title="총비용"
              statistic={{
                value: summary?.total_cost_usd ?? 0,
                prefix: '$',
                description: summary ? formatUsd(summary.total_cost_usd) : '데이터 없음',
                icon: <DollarOutlined style={{ fontSize: 24, color: '#cf1322' }} />,
              }}
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <StatisticCard
              title="영업이익"
              statistic={{
                value: summary?.operating_profit_usd ?? 0,
                prefix: '$',
                description: summary ? formatUsd(summary.operating_profit_usd) : '데이터 없음',
                icon: <DollarOutlined style={{ fontSize: 24, color: (summary?.operating_profit_usd ?? 0) >= 0 ? '#52c41a' : '#cf1322' }} />,
              }}
            />
          </Col>
        </Row>
      </Spin>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card title="최신 버전" extra={<Button type="link" onClick={() => navigate('/versions')}>전체 보기</Button>}>
            <List
              dataSource={recentVersions}
              renderItem={(item) => (
                <List.Item>
                  <List.Item.Meta
                    title={
                      <span>
                        {item.version_name}{' '}
                        <Tag color={STATUS_COLOR[item.status] ?? 'default'}>{item.status}</Tag>
                      </span>
                    }
                    description={`${item.year}년`}
                  />
                </List.Item>
              )}
              locale={{ emptyText: '등록된 버전이 없습니다.' }}
            />
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="빠른 실행">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              block
              onClick={() => navigate('/versions')}
            >
              새 버전 만들기
            </Button>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
