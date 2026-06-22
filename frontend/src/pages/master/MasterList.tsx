// 제네릭 마스터 목록 컴포넌트 - ProTable 기반 CRUD, 컬럼/폼 필드를 props로 받음
import React, { useRef, useState } from 'react';
import { ProTable, ModalForm, ProFormText, ProFormDigit, ProFormSelect } from '@ant-design/pro-components';
import type { ProColumns, ActionType } from '@ant-design/pro-components';
import { Button, message, Popconfirm, Space } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { apiClient } from '@/api/client';

export interface MasterListColumn extends ProColumns {
  dataIndex: string;
  formItem?: React.ReactNode;
}

export interface FormFieldConfig {
  name: string;
  label: string;
  type: 'text' | 'digit' | 'select';
  placeholder?: string;
  required?: boolean;
  options?: { label: string; value: string | number }[];
}

interface MasterListProps {
  title: string;
  columns: MasterListColumn[];
  apiUrl: string;
  formFields: FormFieldConfig[];
  rowKey?: string;
}

interface RecordType extends Record<string, unknown> {
  id?: number;
  [key: string]: unknown;
}

export function MasterList({ title, columns, apiUrl, formFields, rowKey = 'id' }: MasterListProps) {
  const actionRef = useRef<ActionType>();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState<RecordType | null>(null);

  const fetchData = async (params: Record<string, unknown>) => {
    const res = await apiClient.get<RecordType[]>(apiUrl, { params });
    const data = Array.isArray(res.data) ? res.data : [];
    return { data, success: true, total: data.length };
  };

  const handleSubmit = async (values: Record<string, unknown>) => {
    try {
      if (editingRecord?.id) {
        await apiClient.put(`${apiUrl}/${editingRecord.id}`, values);
        message.success('수정되었습니다.');
      } else {
        await apiClient.post(apiUrl, values);
        message.success('등록되었습니다.');
      }
      setModalVisible(false);
      setEditingRecord(null);
      actionRef.current?.reload();
    } catch {
      message.error('저장에 실패했습니다.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiClient.delete(`${apiUrl}/${id}`);
      message.success('삭제되었습니다.');
      actionRef.current?.reload();
    } catch {
      message.error('삭제에 실패했습니다.');
    }
  };

  const renderFormField = (field: FormFieldConfig) => {
    const rules = field.required ? [{ required: true, message: `${field.label}을(를) 입력하세요` }] : [];
    if (field.type === 'digit') {
      return <ProFormDigit name={field.name} label={field.label} placeholder={field.placeholder} rules={rules} width="md" />;
    }
    if (field.type === 'select') {
      return <ProFormSelect name={field.name} label={field.label} placeholder={field.placeholder} rules={rules} options={field.options} width="md" />;
    }
    return <ProFormText name={field.name} label={field.label} placeholder={field.placeholder} rules={rules} width="md" />;
  };

  const actionColumn: ProColumns<RecordType> = {
    title: '액션',
    valueType: 'option',
    width: 120,
    render: (_, record) => (
      <Space>
        <Button
          type="link"
          size="small"
          icon={<EditOutlined />}
          onClick={() => {
            setEditingRecord(record);
            setModalVisible(true);
          }}
        />
        <Popconfirm title="정말 삭제하시겠습니까?" onConfirm={() => record.id && handleDelete(record.id)}>
          <Button type="link" size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      </Space>
    ),
  };

  return (
    <>
      <ProTable<RecordType>
        headerTitle={title}
        actionRef={actionRef}
        rowKey={rowKey}
        request={fetchData}
        columns={[...columns, actionColumn]}
        search={false}
        pagination={{ pageSize: 20 }}
        toolBarRender={() => [
          <Button
            key="create"
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingRecord(null);
              setModalVisible(true);
            }}
          >
            등록
          </Button>,
        ]}
      />
      <ModalForm
        title={editingRecord ? '수정' : '등록'}
        open={modalVisible}
        onOpenChange={setModalVisible}
        onFinish={handleSubmit}
        initialValues={editingRecord ?? undefined}
        modalProps={{ destroyOnClose: true }}
      >
        {formFields.map((field) => (
          <div key={field.name}>{renderFormField(field)}</div>
        ))}
      </ModalForm>
    </>
  );
}
