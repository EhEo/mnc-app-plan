// 자재 관리 목록 페이지 - 코드, 명칭, 단가(USD/kg), 적용일 컬럼
import { MasterList } from './MasterList';
import type { MasterListColumn, FormFieldConfig } from './MasterList';

const columns: MasterListColumn[] = [
  { title: '코드', dataIndex: 'code', width: 120 },
  { title: '명칭', dataIndex: 'name', width: 200 },
  { title: '단가(USD/kg)', dataIndex: 'unit_price', width: 120 },
  { title: '적용일', dataIndex: 'effective_date', width: 120, valueType: 'date' },
];

const formFields: FormFieldConfig[] = [
  { name: 'code', label: '코드', type: 'text', required: true },
  { name: 'name', label: '명칭', type: 'text', required: true },
  { name: 'unit_price', label: '단가(USD/kg)', type: 'digit' },
];

export function MaterialList() {
  return <MasterList title="자재 관리" columns={columns} apiUrl="/master/materials" formFields={formFields} />;
}
