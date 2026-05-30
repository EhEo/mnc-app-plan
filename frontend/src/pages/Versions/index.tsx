// 버전관리 페이지 - 버전 목록, 스냅샷 생성, 상태 변경
import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/api/client';
import {
  Card,
  Table,
  Tag,
  Button,
  Select,
  Modal,
  Input,
  message,
  Space,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CameraOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

interface Version {
  id: number;
  version_name: string;
  version_type?: string;
  year: number;
  status: string;
  scenario?: string;
  created_by?: string;
  created_at: string;
}

const STATUS_COLOR: Record<string, string> = {
  draft: 'blue',
  review: 'orange',
  approved: 'green',
  locked: 'red',
};

const STATUS_OPTIONS = ['draft', 'review', 'approved', 'locked'];

export function Versions() {
  const currentYear = dayjs().year();

  const [data, setData] = useState<Version[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [snapshotModalVisible, setSnapshotModalVisible] = useState(false);
  const [snapshotTarget, setSnapshotTarget] = useState<Version | null>(null);
  const [snapshotName, setSnapshotName] = useState('');

  const fetchVersions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<Version[]>('/versions', {
        params: { year: selectedYear },
      });
      setData(res.data);
    } catch {
      message.error('버전 목록을 불러오지 못했습니다.');
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [selectedYear]);

  useEffect(() => {
    fetchVersions();
  }, [fetchVersions]);

  const handleSnapshot = async () => {
    if (!snapshotTarget || !snapshotName.trim()) {
      message.warning('스냅샷 이름을 입력하세요.');
      return;
    }
    try {
      await apiClient.post(`/versions/${snapshotTarget.id}/snapshot`, null, {
        params: { name: snapshotName.trim() },
      });
      message.success('스냅샷이 생성되었습니다.');
      setSnapshotModalVisible(false);
      setSnapshotName('');
      setSnapshotTarget(null);
      fetchVersions();
    } catch {
      message.error('스냅샷 생성에 실패했습니다.');
    }
  };

  const handleStatusChange = async (versionId: number, newStatus: string) => {
    try {
      await apiClient.put(`/versions/${versionId}/status`, null, {
        params: { status: newStatus },
      });
      message.success('상태가 변경되었습니다.');
      fetchVersions();
    } catch {
      message.error('상태 변경에 실패했습니다.');
    }
  };

  const columns: ColumnsType<Version> = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 60,
    },
    {
      title: '유형',
      dataIndex: 'version_type',
      key: 'version_type',
      width: 100,
      render: (val: string) => val ?? '-',
    },
    {
      title: '버전명',
      dataIndex: 'version_name',
      key: 'version_name',
      width: 180,
    },
    {
      title: '연도',
      dataIndex: 'year',
      key: 'year',
      width: 80,
    },
    {
      title: '상태',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => (
        <Tag color={STATUS_COLOR[status] ?? 'default'}>{status}</Tag>
      ),
    },
    {
      title: '시나리오',
      dataIndex: 'scenario',
      key: 'scenario',
      width: 120,
      render: (val: string) => val ?? '-',
    },
    {
      title: '생성자',
      dataIndex: 'created_by',
      key: 'created_by',
      width: 100,
      render: (val: string) => val ?? '-',
    },
    {
      title: '생성일',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 140,
      render: (val: string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm') : '-'),
    },
    {
      title: '액션',
      key: 'actions',
      width: 220,
      render: (_: unknown, record: Version) => (
        <Space>
          <Button
            size="small"
            icon={<CameraOutlined />}
            onClick={() => {
              setSnapshotTarget(record);
              setSnapshotModalVisible(true);
            }}
          >
            스냅샷
          </Button>
          <Select
            size="small"
            value={record.status}
            style={{ width: 110 }}
            onChange={(val) => handleStatusChange(record.id, val)}
            options={STATUS_OPTIONS.map((s) => ({
              label: (
                <span>
                  <Tag color={STATUS_COLOR[s]} style={{ marginRight: 4 }}>
                    {s}
                  </Tag>
                </span>
              ),
              value: s,
            }))}
          />
        </Space>
      ),
    },
  ];

  const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  return (
    <div style={{ padding: 24 }}>
      <Card>
        <Space style={{ marginBottom: 16 }}>
          <span>연도:</span>
          <Select
            value={selectedYear}
            onChange={setSelectedYear}
            style={{ width: 120 }}
            options={yearOptions.map((y) => ({ label: `${y}년`, value: y }))}
          />
        </Space>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={data}
          loading={loading}
          pagination={{ pageSize: 20 }}
          scroll={{ x: 1100 }}
          size="small"
        />
      </Card>

      <Modal
        title={`스냅샷 생성 - ${snapshotTarget?.version_name ?? ''}`}
        open={snapshotModalVisible}
        onOk={handleSnapshot}
        onCancel={() => {
          setSnapshotModalVisible(false);
          setSnapshotName('');
          setSnapshotTarget(null);
        }}
        okText="생성"
        cancelText="취소"
      >
        <Input
          placeholder="스냅샷 이름을 입력하세요"
          value={snapshotName}
          onChange={(e) => setSnapshotName(e.target.value)}
          onPressEnter={handleSnapshot}
        />
      </Modal>
    </div>
  );
}
