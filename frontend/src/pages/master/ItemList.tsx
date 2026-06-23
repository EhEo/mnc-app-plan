// 품목 관리 목록 페이지 - 코드, 명칭, 고객사, 카테고리, 재질(자재마스터 연동), 샷중량, 외주여부 컬럼
import { useEffect, useState } from 'react';
import { MasterList } from './MasterList';
import type { MasterListColumn, FormFieldConfig } from './MasterList';
import { apiClient } from '@/api/client';

const columns: MasterListColumn[] = [
  { title: '코드', dataIndex: 'code', width: 100 },
  { title: '명칭', dataIndex: 'name', width: 150 },
  { title: '고객사', dataIndex: 'customer_name', width: 120 },
  { title: '카테고리', dataIndex: 'category', width: 100 },
  { title: '재질', dataIndex: 'material_id', width: 100 },
  { title: '샷중량(kg)', dataIndex: 'weight_shot', width: 100 },
  { title: '외주여부', dataIndex: 'outsourcing_flag', width: 80, valueEnum: { true: { text: '외주' }, false: { text: '내부' } } },
];

export function ItemList() {
  const [materialOptions, setMaterialOptions] = useState<{ label: string; value: number }[]>([]);

  useEffect(() => {
    apiClient
      .get<{ id: number; code: string; name: string }[]>('/master/materials')
      .then((res) => {
        const opts = (Array.isArray(res.data) ? res.data : []).map((m) => ({
          label: `${m.code} - ${m.name}`,
          value: m.id,
        }));
        setMaterialOptions(opts);
      })
      .catch(() => {});
  }, []);

  const formFields: FormFieldConfig[] = [
    { name: 'code', label: '코드', type: 'text', required: true },
    { name: 'name', label: '명칭', type: 'text', required: true },
    { name: 'customer_id', label: '고객사 ID', type: 'digit' },
    { name: 'category', label: '카테고리', type: 'select', options: [
      { label: 'Mobile', value: 'Mobile' },
      { label: 'Auto', value: 'Auto' },
      { label: 'Industrial', value: 'Industrial' },
    ] },
    { name: 'material_id', label: '재질', type: 'select', required: true, options: materialOptions },
    { name: 'weight_shot', label: '샷중량(kg)', type: 'digit' },
    { name: 'weight_product', label: '제품중량(kg)', type: 'digit' },
    { name: 'cavity', label: '캐비티 수', type: 'digit' },
    { name: 'standard_utilization_rate', label: '표준 가동률', type: 'digit' },
    { name: 'standard_process_yield', label: '표준 수율', type: 'digit' },
    { name: 'outsourcing_flag', label: '외주여부', type: 'select', options: [{ label: '외주', value: 'true' }, { label: '내부', value: 'false' }] },
    { name: 'outsourcing_vendor', label: '외주업체', type: 'text' },
    { name: 'outsourcing_unit_price', label: '외주단가(USD)', type: 'digit' },
  ];

  return <MasterList title="품목 관리" columns={columns} apiUrl="/master/items" formFields={formFields} />;
}
