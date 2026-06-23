// 공정 관리 목록 페이지 - 코드, 명칭, 유형, 표준수율 컬럼
import { MasterList } from './MasterList';
import type { MasterListColumn, FormFieldConfig } from './MasterList';

const columns: MasterListColumn[] = [
  { title: '코드', dataIndex: 'code', width: 120 },
  { title: '명칭', dataIndex: 'name', width: 200 },
  { title: '유형', dataIndex: 'process_type', width: 120 },
  { title: '표준수율', dataIndex: 'standard_yield', width: 100 },
];

const formFields: FormFieldConfig[] = [
  { name: 'code', label: '코드', type: 'text', required: true },
  { name: 'name', label: '명칭', type: 'text', required: true },
  { name: 'process_type', label: '유형', type: 'text' },
  { name: 'standard_yield', label: '표준수율', type: 'digit' },
];

export function ProcessList() {
  return <MasterList title="공정 관리" columns={columns} apiUrl="/master/processes" formFields={formFields} />;
}
