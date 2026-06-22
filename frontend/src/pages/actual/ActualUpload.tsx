// 실적 Excel 업로드 페이지 - 5개 시트(매출/생산/원가/투자/자금) 일괄 업로드
import { useState } from 'react';
import { Upload, Button, Table, Alert, Typography, Space, Tag } from 'antd';
import { UploadOutlined, DownloadOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd';
import { apiClient } from '@/api/client';

const { Title, Text } = Typography;

interface SheetUploadResult {
  sheet: string;
  inserted: number;
  updated: number;
  errors: string[];
}

interface UploadResponse {
  results: SheetUploadResult[];
  total_inserted: number;
  total_updated: number;
  total_errors: number;
}

const SHEET_FORMAT = [
  { sheet: '매출', columns: '연도 / 월 / 품목코드 / 수량 / 금액(USD)' },
  { sheet: '생산', columns: '연도 / 월 / 품목코드 / 수량' },
  { sheet: '원가', columns: '연도 / 월 / 구분 / 계정 / 금액(USD)' },
  { sheet: '투자', columns: '연도 / 월 / 항목명 / 금액(USD)' },
  { sheet: '자금', columns: '연도 / 월 / 구분 / 계정 / 금액(USD)' },
];

export function ActualUpload() {
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<UploadResponse | null>(null);

  const handleUpload = async () => {
    const file = fileList[0]?.originFileObj;
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      const res = await apiClient.post<UploadResponse>('/actuals/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res.data);
      setFileList([]);
    } catch {
      setResult(null);
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadTemplate = () => {
    const lines = [
      '# 실적 업로드 Excel 템플릿 안내',
      '',
      '파일에 아래 시트명으로 각 시트를 생성하세요.',
      '',
      ...SHEET_FORMAT.map((f) => `시트명: ${f.sheet}\n컬럼: ${f.columns}`),
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '실적업로드_안내.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const resultColumns = [
    { title: '시트', dataIndex: 'sheet', width: 80 },
    {
      title: '신규', dataIndex: 'inserted', width: 70, align: 'right' as const,
      render: (v: number) => <Tag color={v > 0 ? 'green' : 'default'}>{v}</Tag>,
    },
    {
      title: '수정', dataIndex: 'updated', width: 70, align: 'right' as const,
      render: (v: number) => <Tag color={v > 0 ? 'blue' : 'default'}>{v}</Tag>,
    },
    {
      title: '오류', dataIndex: 'errors', width: 400,
      render: (errors: string[]) =>
        errors.length === 0
          ? <Tag color="success">없음</Tag>
          : errors.map((e, i) => <div key={i} style={{ color: '#cf1322', fontSize: 12 }}>{e}</div>),
    },
  ];

  return (
    <div style={{ maxWidth: 800 }}>
      <Title level={4} style={{ marginBottom: 16 }}>실적 데이터 업로드</Title>

      <Alert
        type="info"
        style={{ marginBottom: 16 }}
        message="Excel 파일 형식"
        description={
          <Space direction="vertical" size={2}>
            {SHEET_FORMAT.map((f) => (
              <Text key={f.sheet}>
                <Text strong>[{f.sheet}]</Text> {f.columns}
              </Text>
            ))}
          </Space>
        }
      />

      <Space style={{ marginBottom: 16 }}>
        <Upload
          accept=".xlsx,.xlsm"
          maxCount={1}
          fileList={fileList}
          beforeUpload={(file) => { setFileList([file]); return false; }}
          onRemove={() => setFileList([])}
        >
          <Button icon={<UploadOutlined />}>파일 선택</Button>
        </Upload>
        <Button
          type="primary"
          onClick={handleUpload}
          disabled={fileList.length === 0}
          loading={uploading}
        >
          업로드
        </Button>
        <Button icon={<DownloadOutlined />} onClick={handleDownloadTemplate}>
          양식 안내
        </Button>
      </Space>

      {result && (
        <>
          <Alert
            type={result.total_errors === 0 ? 'success' : 'warning'}
            message={`신규 ${result.total_inserted}건 / 수정 ${result.total_updated}건 / 오류 ${result.total_errors}건`}
            style={{ marginBottom: 12 }}
          />
          <Table
            rowKey="sheet"
            columns={resultColumns}
            dataSource={result.results}
            pagination={false}
            size="small"
          />
        </>
      )}
    </div>
  );
}
