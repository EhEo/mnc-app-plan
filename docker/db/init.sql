-- BMS Database Initialization Script
-- M&C Vietnam Business Management System (연간/월간 사업관리 시스템)

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- MASTER TABLES
-- ============================================

CREATE TABLE mst_customer (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    country VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE mst_material (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    price_usd_per_kg NUMERIC(10,4) NOT NULL,
    effective_from DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE mst_item (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    customer_id INTEGER REFERENCES mst_customer(id),
    category VARCHAR(50) NOT NULL CHECK (category IN ('Mobile', 'Auto', 'Industrial')),
    material_id INTEGER NOT NULL REFERENCES mst_material(id),
    weight_shot NUMERIC(10,4),
    weight_product NUMERIC(10,4),
    cavity INTEGER DEFAULT 1,
    active BOOLEAN DEFAULT TRUE,
    standard_cycle_time NUMERIC(10,4),
    standard_utilization_rate NUMERIC(5,4),
    standard_process_yield NUMERIC(5,4),
    outsourcing_flag BOOLEAN DEFAULT FALSE,
    outsourcing_vendor VARCHAR(200),
    outsourcing_unit_price NUMERIC(12,2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE mst_item_price (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL REFERENCES mst_item(id),
    price_usd NUMERIC(12,4) NOT NULL,
    effective_from DATE NOT NULL,
    effective_to DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE mst_process (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('Casting', 'Machining', 'Surface', 'Assembly')),
    std_yield NUMERIC(5,4) NOT NULL DEFAULT 1.0,
    labor_coef NUMERIC(5,4) DEFAULT 1.0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE mst_item_routing (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL REFERENCES mst_item(id),
    process_id INTEGER NOT NULL REFERENCES mst_process(id),
    sequence INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(item_id, process_id)
);

CREATE TABLE mst_workstation (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    process_id INTEGER REFERENCES mst_process(id),
    daily_hours NUMERIC(6,2) DEFAULT 24,
    monthly_days NUMERIC(6,2) DEFAULT 26,
    utilization_rate NUMERIC(5,4) DEFAULT 0.9300,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE mst_ws_uph (
    id SERIAL PRIMARY KEY,
    workstation_id INTEGER NOT NULL REFERENCES mst_workstation(id),
    item_id INTEGER NOT NULL REFERENCES mst_item(id),
    uph NUMERIC(10,2) NOT NULL,
    effective_from DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(workstation_id, item_id, effective_from)
);

CREATE TABLE mst_equipment (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    type VARCHAR(50) NOT NULL,
    owned_qty INTEGER DEFAULT 0,
    leased_qty INTEGER DEFAULT 0,
    capa_per_day NUMERIC(10,2),
    acquisition_cost NUMERIC(15,2),
    useful_life_years INTEGER,
    lease_monthly_fee NUMERIC(12,2),
    operational_from DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE mst_labor_rate (
    id SERIAL PRIMARY KEY,
    dept VARCHAR(100) NOT NULL,
    grade VARCHAR(100) NOT NULL,
    nationality VARCHAR(20) NOT NULL CHECK (nationality IN ('Foreigner', 'VN')),
    monthly_salary_usd NUMERIC(12,2) NOT NULL,
    increase_rate NUMERIC(5,4) DEFAULT 0,
    insurance_rate NUMERIC(5,4) DEFAULT 0.235,
    meal_rate_usd NUMERIC(10,2) DEFAULT 0,
    welfare_rate NUMERIC(5,4) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE mst_fx_rate (
    id SERIAL PRIMARY KEY,
    from_currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    to_currency VARCHAR(3) NOT NULL,
    rate NUMERIC(15,6) NOT NULL,
    rate_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE mst_ratio (
    id SERIAL PRIMARY KEY,
    category VARCHAR(20) NOT NULL CHECK (category IN ('COGS', 'SGA')),
    account VARCHAR(200) NOT NULL,
    ratio_pct NUMERIC(8,4) NOT NULL,
    effective_from DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE mst_user (
    id SERIAL PRIMARY KEY,
    login_id VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(200) NOT NULL,
    dept VARCHAR(100),
    role VARCHAR(20) NOT NULL CHECK (role IN ('SYSTEM_ADMIN', 'EXEC', 'PLANNER', 'SALES', 'PRODUCTION', 'HR', 'FINANCE', 'VIEWER')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE mst_role_permission (
    id SERIAL PRIMARY KEY,
    role VARCHAR(20) NOT NULL,
    module VARCHAR(50) NOT NULL,
    can_create BOOLEAN DEFAULT FALSE,
    can_read BOOLEAN DEFAULT TRUE,
    can_update BOOLEAN DEFAULT FALSE,
    can_delete BOOLEAN DEFAULT FALSE,
    can_approve BOOLEAN DEFAULT FALSE,
    UNIQUE(role, module)
);

-- ============================================
-- PLAN TABLES
-- ============================================

CREATE TABLE plan_version (
    id SERIAL PRIMARY KEY,
    version_type VARCHAR(20) NOT NULL CHECK (version_type IN ('weekly', 'monthly', 'quarterly', 'annual', 'scenario')),
    version_name VARCHAR(200) NOT NULL,
    parent_id INTEGER REFERENCES plan_version(id),
    status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'approved', 'locked')),
    scenario_type VARCHAR(20) CHECK (scenario_type IN ('base', 'best', 'worst', 'whatif')),
    year INTEGER NOT NULL,
    description TEXT,
    created_by INTEGER REFERENCES mst_user(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    locked_at TIMESTAMPTZ,
    locked_by INTEGER REFERENCES mst_user(id)
);

CREATE TABLE plan_sales (
    id SERIAL PRIMARY KEY,
    version_id INTEGER NOT NULL REFERENCES plan_version(id),
    item_id INTEGER NOT NULL REFERENCES mst_item(id),
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    qty INTEGER NOT NULL DEFAULT 0,
    unit_price_usd NUMERIC(12,4),
    amount_usd NUMERIC(15,2),
    override_price BOOLEAN DEFAULT FALSE,
    override_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(version_id, item_id, year, month)
);

CREATE TABLE plan_production (
    id SERIAL PRIMARY KEY,
    version_id INTEGER NOT NULL REFERENCES plan_version(id),
    item_id INTEGER NOT NULL REFERENCES mst_item(id),
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    plan_qty INTEGER NOT NULL DEFAULT 0,
    equipment_hours NUMERIC(12,4),
    equip_count NUMERIC(8,2),
    override_qty INTEGER,
    override_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(version_id, item_id, year, month)
);

CREATE TABLE plan_labor_fixed (
    id SERIAL PRIMARY KEY,
    version_id INTEGER NOT NULL REFERENCES plan_version(id),
    dept VARCHAR(100) NOT NULL,
    grade VARCHAR(100) NOT NULL,
    nationality VARCHAR(20) NOT NULL,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    headcount INTEGER NOT NULL DEFAULT 0,
    cost_usd NUMERIC(12,2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(version_id, dept, grade, nationality, year, month)
);

CREATE TABLE plan_labor_direct (
    id SERIAL PRIMARY KEY,
    version_id INTEGER NOT NULL REFERENCES plan_version(id),
    workstation_id INTEGER NOT NULL REFERENCES mst_workstation(id),
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    required_hours NUMERIC(12,4),
    required_headcount NUMERIC(10,2),
    override_headcount INTEGER,
    override_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(version_id, workstation_id, year, month)
);

CREATE TABLE plan_material (
    id SERIAL PRIMARY KEY,
    version_id INTEGER NOT NULL REFERENCES plan_version(id),
    material_id INTEGER NOT NULL REFERENCES mst_material(id),
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    qty_kg NUMERIC(15,4) NOT NULL DEFAULT 0,
    unit_price_usd_per_kg NUMERIC(10,4),
    amount_usd NUMERIC(15,2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(version_id, material_id, year, month)
);

CREATE TABLE plan_outsourcing (
    id SERIAL PRIMARY KEY,
    version_id INTEGER NOT NULL REFERENCES plan_version(id),
    item_id INTEGER NOT NULL REFERENCES mst_item(id),
    process_id INTEGER NOT NULL REFERENCES mst_process(id),
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    qty INTEGER NOT NULL DEFAULT 0,
    unit_price_usd NUMERIC(12,4),
    amount_usd NUMERIC(15,2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(version_id, item_id, process_id, year, month)
);

CREATE TABLE plan_expense (
    id SERIAL PRIMARY KEY,
    version_id INTEGER NOT NULL REFERENCES plan_version(id),
    category VARCHAR(20) NOT NULL CHECK (category IN ('COGS', 'SGA', 'NonOp')),
    account VARCHAR(200) NOT NULL,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    amount_usd NUMERIC(15,2) NOT NULL DEFAULT 0,
    source VARCHAR(20) NOT NULL DEFAULT 'auto' CHECK (source IN ('auto', 'fixed', 'manual')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(version_id, category, account, year, month)
);

CREATE TABLE plan_investment (
    id SERIAL PRIMARY KEY,
    version_id INTEGER NOT NULL REFERENCES plan_version(id),
    category VARCHAR(50) NOT NULL CHECK (category IN ('IT', 'Mold', 'Production1', 'Production2', 'QC', 'Facility')),
    item_name VARCHAR(200) NOT NULL,
    qty INTEGER NOT NULL DEFAULT 1,
    unit_price_usd NUMERIC(15,2),
    total_usd NUMERIC(15,2),
    acquisition_date DATE,
    finance_method VARCHAR(20) CHECK (finance_method IN ('equity', 'long_term_loan', 'lease', 'rental')),
    depreciation_method VARCHAR(20) DEFAULT 'straight_line' CHECK (depreciation_method IN ('straight_line', 'declining')),
    useful_life_years INTEGER,
    interest_rate NUMERIC(5,4),
    term_months INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE plan_fa_loan (
    id SERIAL PRIMARY KEY,
    version_id INTEGER NOT NULL REFERENCES plan_version(id),
    equipment_name VARCHAR(200) NOT NULL,
    lender VARCHAR(200),
    principal_usd NUMERIC(15,2) NOT NULL,
    remaining_principal_usd NUMERIC(15,2),
    term_months INTEGER,
    interest_rate NUMERIC(5,4),
    start_date DATE,
    monthly_principal_usd NUMERIC(12,2),
    monthly_interest_usd NUMERIC(12,2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE plan_is (
    id SERIAL PRIMARY KEY,
    version_id INTEGER NOT NULL REFERENCES plan_version(id),
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    account VARCHAR(200) NOT NULL,
    amount_usd NUMERIC(15,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(version_id, year, month, account)
);

CREATE TABLE plan_cf (
    id SERIAL PRIMARY KEY,
    version_id INTEGER NOT NULL REFERENCES plan_version(id),
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    category VARCHAR(20) NOT NULL CHECK (category IN ('operating', 'investing', 'financing')),
    account VARCHAR(200) NOT NULL,
    amount_usd NUMERIC(15,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(version_id, year, month, category, account)
);

-- ============================================
-- ACTUAL TABLES
-- ============================================

CREATE TABLE act_sales (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL REFERENCES mst_item(id),
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    qty INTEGER NOT NULL DEFAULT 0,
    unit_price_act NUMERIC(12,4),
    amount_usd NUMERIC(15,2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(item_id, year, month)
);

CREATE TABLE act_production (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL REFERENCES mst_item(id),
    workstation_id INTEGER REFERENCES mst_workstation(id),
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    qty INTEGER NOT NULL DEFAULT 0,
    actual_yield NUMERIC(5,4),
    actual_uph NUMERIC(10,2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE act_labor (
    id SERIAL PRIMARY KEY,
    dept VARCHAR(100) NOT NULL,
    workstation_id INTEGER REFERENCES mst_workstation(id),
    grade VARCHAR(100),
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    headcount INTEGER NOT NULL DEFAULT 0,
    work_hours NUMERIC(10,2),
    cost_usd NUMERIC(12,2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE act_material (
    id SERIAL PRIMARY KEY,
    material_id INTEGER NOT NULL REFERENCES mst_material(id),
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    qty_kg NUMERIC(15,4) NOT NULL DEFAULT 0,
    unit_price_act NUMERIC(10,4),
    amount_usd NUMERIC(15,2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(material_id, year, month)
);

CREATE TABLE act_outsourcing (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL REFERENCES mst_item(id),
    process_id INTEGER NOT NULL REFERENCES mst_process(id),
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    qty INTEGER NOT NULL DEFAULT 0,
    unit_price_act NUMERIC(12,4),
    amount_usd NUMERIC(15,2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE act_expense (
    id SERIAL PRIMARY KEY,
    category VARCHAR(20) NOT NULL,
    account VARCHAR(200) NOT NULL,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    amount_usd NUMERIC(15,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(category, account, year, month)
);

CREATE TABLE act_is (
    id SERIAL PRIMARY KEY,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    account VARCHAR(200) NOT NULL,
    amount_usd NUMERIC(15,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(year, month, account)
);

CREATE TABLE act_cf (
    id SERIAL PRIMARY KEY,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    account VARCHAR(200) NOT NULL,
    amount_usd NUMERIC(15,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(year, month, account)
);

CREATE TABLE variance_report (
    id SERIAL PRIMARY KEY,
    plan_version_id INTEGER NOT NULL REFERENCES plan_version(id),
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    dimension VARCHAR(100) NOT NULL,
    metric VARCHAR(200) NOT NULL,
    plan_value NUMERIC(15,2),
    actual_value NUMERIC(15,2),
    variance_abs NUMERIC(15,2),
    variance_pct NUMERIC(8,4),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- HISTORY / LOG TABLES
-- ============================================

CREATE TABLE master_update_proposal (
    id SERIAL PRIMARY KEY,
    master_table VARCHAR(100) NOT NULL,
    master_id INTEGER NOT NULL,
    field VARCHAR(200) NOT NULL,
    current_value TEXT,
    proposed_value TEXT,
    basis TEXT,
    weight_config VARCHAR(100),
    approval_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
    approver_id INTEGER REFERENCES mst_user(id),
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE audit_log (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES mst_user(id),
    action VARCHAR(20) NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    table_name VARCHAR(100) NOT NULL,
    record_id INTEGER,
    before_json JSONB,
    after_json JSONB,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE change_log (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES mst_user(id),
    version_id INTEGER REFERENCES plan_version(id),
    summary VARCHAR(500),
    reason TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX idx_item_customer ON mst_item(customer_id);
CREATE INDEX idx_item_category ON mst_item(category);
CREATE INDEX idx_item_active ON mst_item(active);
CREATE INDEX idx_item_price_item ON mst_item_price(item_id, effective_from);
CREATE INDEX idx_routing_item ON mst_item_routing(item_id);
CREATE INDEX idx_routing_process ON mst_item_routing(process_id);
CREATE INDEX idx_ws_uph_lookup ON mst_ws_uph(workstation_id, item_id);
CREATE INDEX idx_fx_rate_date ON mst_fx_rate(to_currency, rate_date);
CREATE INDEX idx_user_role ON mst_user(role);
CREATE INDEX idx_plan_version_type ON plan_version(version_type, year);
CREATE INDEX idx_plan_version_status ON plan_version(status);
CREATE INDEX idx_sales_version ON plan_sales(version_id);
CREATE INDEX idx_sales_item ON plan_sales(item_id);
CREATE INDEX idx_production_version ON plan_production(version_id);
CREATE INDEX idx_labor_fixed_version ON plan_labor_fixed(version_id);
CREATE INDEX idx_labor_direct_version ON plan_labor_direct(version_id);
CREATE INDEX idx_material_version ON plan_material(version_id);
CREATE INDEX idx_outsourcing_version ON plan_outsourcing(version_id);
CREATE INDEX idx_expense_version ON plan_expense(version_id);
CREATE INDEX idx_investment_version ON plan_investment(version_id);
CREATE INDEX idx_fa_loan_version ON plan_fa_loan(version_id);
CREATE INDEX idx_is_version ON plan_is(version_id);
CREATE INDEX idx_cf_version ON plan_cf(version_id);
CREATE INDEX idx_audit_log_table ON audit_log(table_name, record_id);
CREATE INDEX idx_audit_log_timestamp ON audit_log(timestamp);
CREATE INDEX idx_proposal_status ON master_update_proposal(approval_status);

-- ============================================
-- TRIGGERS (updated_at 자동 갱신)
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_customer_updated BEFORE UPDATE ON mst_customer FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_item_updated BEFORE UPDATE ON mst_item FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_process_updated BEFORE UPDATE ON mst_process FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_workstation_updated BEFORE UPDATE ON mst_workstation FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_equipment_updated BEFORE UPDATE ON mst_equipment FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_labor_rate_updated BEFORE UPDATE ON mst_labor_rate FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_user_updated BEFORE UPDATE ON mst_user FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_sales_updated BEFORE UPDATE ON plan_sales FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_labor_fixed_updated BEFORE UPDATE ON plan_labor_fixed FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================
-- SEED DATA
-- ============================================

-- 기본 관리자 계정 (비밀번호: admin123, bcrypt hash)
-- Hash generated inside Docker container (bcrypt 4.x compatible)
INSERT INTO mst_user (login_id, password_hash, name, dept, role) VALUES
('admin', '$2b$12$lmyxgvcIvqsj8VRTZHTt8ub2GOvhUxUs6CJmw60y.oDQmKjzA37iy', '시스템 관리자', 'IT', 'SYSTEM_ADMIN');

-- 역할별 권한 매트릭스 (URD 기준 전체 CRUD 매트릭스)
INSERT INTO mst_role_permission (role, module, can_create, can_read, can_update, can_delete, can_approve) VALUES
-- SYSTEM_ADMIN: 모든 모듈 전권
('SYSTEM_ADMIN', 'users', TRUE, TRUE, TRUE, TRUE, FALSE),
('SYSTEM_ADMIN', 'master', TRUE, TRUE, TRUE, TRUE, FALSE),
('SYSTEM_ADMIN', 's_plan', TRUE, TRUE, TRUE, TRUE, FALSE),
('SYSTEM_ADMIN', 'p_plan', TRUE, TRUE, TRUE, TRUE, FALSE),
('SYSTEM_ADMIN', 'l_plan', TRUE, TRUE, TRUE, TRUE, FALSE),
('SYSTEM_ADMIN', 'm_plan', TRUE, TRUE, TRUE, TRUE, FALSE),
('SYSTEM_ADMIN', 'o_plan', TRUE, TRUE, TRUE, TRUE, FALSE),
('SYSTEM_ADMIN', 'e_plan', TRUE, TRUE, TRUE, TRUE, FALSE),
('SYSTEM_ADMIN', 'i_plan', TRUE, TRUE, TRUE, TRUE, FALSE),
('SYSTEM_ADMIN', 'fa_loan', TRUE, TRUE, TRUE, TRUE, FALSE),
('SYSTEM_ADMIN', 'is_cf', TRUE, TRUE, TRUE, TRUE, FALSE),
('SYSTEM_ADMIN', 'actuals', TRUE, TRUE, TRUE, TRUE, FALSE),
('SYSTEM_ADMIN', 'scenario', TRUE, TRUE, TRUE, TRUE, FALSE),
('SYSTEM_ADMIN', 'dashboard', FALSE, TRUE, FALSE, FALSE, FALSE),
-- EXEC: 조회 + IS/CF/시나리오 승인
('EXEC', 'master', FALSE, TRUE, FALSE, FALSE, FALSE),
('EXEC', 's_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('EXEC', 'p_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('EXEC', 'l_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('EXEC', 'm_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('EXEC', 'o_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('EXEC', 'e_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('EXEC', 'i_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('EXEC', 'fa_loan', FALSE, TRUE, FALSE, FALSE, FALSE),
('EXEC', 'is_cf', FALSE, TRUE, FALSE, FALSE, TRUE),
('EXEC', 'scenario', FALSE, TRUE, FALSE, FALSE, TRUE),
('EXEC', 'dashboard', FALSE, TRUE, FALSE, FALSE, FALSE),
-- PLANNER: 기준정보/계획 CRUD + 시나리오 관리
('PLANNER', 'master', TRUE, TRUE, TRUE, TRUE, FALSE),
('PLANNER', 's_plan', TRUE, TRUE, TRUE, TRUE, FALSE),
('PLANNER', 'p_plan', TRUE, TRUE, TRUE, FALSE, FALSE),
('PLANNER', 'l_plan', TRUE, TRUE, TRUE, FALSE, FALSE),
('PLANNER', 'm_plan', TRUE, TRUE, TRUE, FALSE, FALSE),
('PLANNER', 'o_plan', TRUE, TRUE, TRUE, FALSE, FALSE),
('PLANNER', 'e_plan', TRUE, TRUE, TRUE, FALSE, FALSE),
('PLANNER', 'i_plan', TRUE, TRUE, TRUE, FALSE, FALSE),
('PLANNER', 'fa_loan', FALSE, TRUE, FALSE, FALSE, FALSE),
('PLANNER', 'is_cf', TRUE, TRUE, TRUE, FALSE, FALSE),
('PLANNER', 'actuals', FALSE, TRUE, FALSE, FALSE, FALSE),
('PLANNER', 'scenario', TRUE, TRUE, TRUE, TRUE, TRUE),
('PLANNER', 'dashboard', FALSE, TRUE, FALSE, FALSE, FALSE),
-- SALES: 매출계획 입력/수정
('SALES', 'master', FALSE, TRUE, FALSE, FALSE, FALSE),
('SALES', 's_plan', TRUE, TRUE, TRUE, FALSE, FALSE),
('SALES', 'p_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('SALES', 'l_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('SALES', 'm_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('SALES', 'o_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('SALES', 'e_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('SALES', 'is_cf', FALSE, TRUE, FALSE, FALSE, FALSE),
('SALES', 'dashboard', FALSE, TRUE, FALSE, FALSE, FALSE),
-- PRODUCTION: 생산계획/공정/UPH 수정
('PRODUCTION', 'master', FALSE, TRUE, TRUE, FALSE, FALSE),
('PRODUCTION', 's_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('PRODUCTION', 'p_plan', TRUE, TRUE, TRUE, FALSE, FALSE),
('PRODUCTION', 'l_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('PRODUCTION', 'dashboard', FALSE, TRUE, FALSE, FALSE, FALSE),
-- HR: 인원계획/인력단가 수정
('HR', 'master', FALSE, TRUE, TRUE, FALSE, FALSE),
('HR', 's_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('HR', 'l_plan', TRUE, TRUE, TRUE, FALSE, FALSE),
('HR', 'dashboard', FALSE, TRUE, FALSE, FALSE, FALSE),
-- FINANCE: 비용/투자/손익/CF 관리
('FINANCE', 'master', FALSE, TRUE, TRUE, FALSE, FALSE),
('FINANCE', 's_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('FINANCE', 'e_plan', FALSE, TRUE, TRUE, FALSE, TRUE),
('FINANCE', 'i_plan', TRUE, TRUE, TRUE, FALSE, FALSE),
('FINANCE', 'fa_loan', TRUE, TRUE, TRUE, FALSE, FALSE),
('FINANCE', 'is_cf', TRUE, TRUE, TRUE, FALSE, TRUE),
('FINANCE', 'dashboard', FALSE, TRUE, FALSE, FALSE, FALSE),
-- VIEWER: 조회만
('VIEWER', 'master', FALSE, TRUE, FALSE, FALSE, FALSE),
('VIEWER', 's_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('VIEWER', 'p_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('VIEWER', 'l_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('VIEWER', 'm_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('VIEWER', 'o_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('VIEWER', 'e_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('VIEWER', 'i_plan', FALSE, TRUE, FALSE, FALSE, FALSE),
('VIEWER', 'is_cf', FALSE, TRUE, FALSE, FALSE, FALSE),
('VIEWER', 'dashboard', FALSE, TRUE, FALSE, FALSE, FALSE);

-- 기본 비율 마스터 (URD 기준)
INSERT INTO mst_ratio (category, account, ratio_pct, effective_from) VALUES
('COGS', '소모품(Oil 등)', 5.5000, '2026-01-01'),
('COGS', 'Tool소모품', 1.2000, '2026-01-01'),
('COGS', '운반비', 0.2100, '2026-01-01'),
('COGS', '출장비', 0.0400, '2026-01-01'),
('COGS', '수리비', 0.6400, '2026-01-01');

-- 기본 환율
INSERT INTO mst_fx_rate (from_currency, to_currency, rate, rate_date) VALUES
('USD', 'KRW', 1450.000000, '2026-01-01'),
('USD', 'SGD', 1.290000, '2026-01-01'),
('USD', 'CNY', 7.100000, '2026-01-01'),
('USD', 'VND', 26400.000000, '2026-01-01');

-- ============================================
-- 기준정보 마스터 시드 데이터 (E2E 테스트용)
-- ============================================

-- 공정 마스터 (4개: Casting→Machining→Surface→Assembly)
INSERT INTO mst_process (id, code, name, type, std_yield, labor_coef) VALUES
(1, 'CAST-01', 'Die Casting', 'Casting',    0.9500, 1.00),
(2, 'MACH-01', 'CNC Machining', 'Machining', 0.9800, 1.10),
(3, 'SURF-01', 'Surface Treatment', 'Surface', 0.9900, 1.00),
(4, 'ASMB-01', 'Assembly', 'Assembly',    0.9950, 1.20);

-- 자재 마스터 (4개: ADC12, S36, S3Y, Mg)
INSERT INTO mst_material (id, code, name, price_usd_per_kg, effective_from) VALUES
(1, 'ADC12', 'ADC12 (Aluminum Alloy)', 2.50, '2026-01-01'),
(2, 'S36',   'S36 (Aluminum Alloy)',   2.80, '2026-01-01'),
(3, 'S3Y',   'S3Y (Aluminum Alloy)',   3.10, '2026-01-01'),
(4, 'Mg',    'Magnesium Alloy',        4.50, '2026-01-01');

-- 고객 마스터 (4개)
INSERT INTO mst_customer (id, code, name, country) VALUES
(1, 'CUST-SM',  'Samsung Electro-Mechanics', 'KR'),
(2, 'CUST-LG',  'LG Innotek',               'KR'),
(3, 'CUST-HT',  'HT (Vietnam)',              'VN'),
(4, 'CUST-BYD', 'BYD Auto',                  'CN');

-- 품목 마스터 (6개: Mobile 2, Auto 2, Industrial 2)
-- 일부 품목은 외주 플래그 설정 (Surface 공정 외주)
-- material_id 참조: 1=ADC12, 2=S36, 3=S3Y, 4=Mg
INSERT INTO mst_item (id, code, name, customer_id, category, material_id, weight_shot, weight_product, cavity, active, standard_cycle_time, standard_utilization_rate, standard_process_yield, outsourcing_flag, outsourcing_vendor, outsourcing_unit_price) VALUES
(1, 'ITM-001', 'SM-G Phone Frame A',      1, 'Mobile',     1, 0.3500, 0.1800, 2, TRUE, 12.0, 0.9300, 0.9500, FALSE, NULL, NULL),
(2, 'ITM-002', 'SM-G Phone Frame B',      1, 'Mobile',     1, 0.4200, 0.2200, 2, TRUE, 14.0, 0.9300, 0.9500, FALSE, NULL, NULL),
(3, 'ITM-003', 'LG EV Inverter Housing',  2, 'Auto',       2, 1.2000, 0.8500, 1, TRUE, 22.0, 0.9000, 0.9300, FALSE, NULL, NULL),
(4, 'ITM-004', 'BYD EV Motor Controller', 4, 'Auto',       3, 2.1000, 1.5000, 1, TRUE, 28.0, 0.8800, 0.9100, TRUE, 'VND Outsourcing Co.', 3.50),
(5, 'ITM-005', 'HT Industrial Bracket',   3, 'Industrial', 1, 0.8000, 0.5500, 4, TRUE, 10.0, 0.9500, 0.9700, FALSE, NULL, NULL),
(6, 'ITM-006', 'HT Camera Module Base',   3, 'Mobile',     4, 0.1500, 0.0800, 8, TRUE,  8.0, 0.9400, 0.9600, TRUE, 'SurfaceTech VN', 2.00);

-- 품목 공정 라우팅 (각 품목별 2~4공정)
INSERT INTO mst_item_routing (item_id, process_id, sequence) VALUES
-- ITM-001: Casting → Machining
(1, 1, 1), (1, 2, 2),
-- ITM-002: Casting → Machining → Surface
(2, 1, 1), (2, 2, 2), (2, 3, 3),
-- ITM-003: Casting → Machining
(3, 1, 1), (3, 2, 2),
-- ITM-004: Casting → Machining → Surface (outsourced)
(4, 1, 1), (4, 2, 2), (4, 3, 3),
-- ITM-005: Casting → Machining → Assembly
(5, 1, 1), (5, 2, 2), (5, 4, 3),
-- ITM-006: Casting → Surface (outsourced, lightweight Mg)
(6, 1, 1), (6, 3, 2);

-- 작업장 마스터 (6개: 2 Casting, 2 Machining, 1 Surface, 1 Assembly)
INSERT INTO mst_workstation (id, code, name, process_id, daily_hours, monthly_days) VALUES
(1, 'DC-LINE-01', 'Die Casting Line 1 (350T)', 1, 22.0, 26),
(2, 'DC-LINE-02', 'Die Casting Line 2 (650T)', 1, 22.0, 26),
(3, 'CNC-LINE-01', 'CNC Machining Line 1',     2, 20.0, 26),
(4, 'CNC-LINE-02', 'CNC Machining Line 2',     2, 20.0, 26),
(5, 'SURF-LINE-01','Surface Treatment Line',    3, 20.0, 25),
(6, 'ASMB-LINE-01','Assembly Line',             4, 20.0, 26);

-- UPH 마스터 (작업장×품목, 실제적인 값)
INSERT INTO mst_ws_uph (workstation_id, item_id, uph, effective_from) VALUES
-- DC-LINE-01 (350T): Mobile 품목
(1, 1, 180, '2026-01-01'),  -- ITM-001: 180개/시간
(1, 2, 150, '2026-01-01'),  -- ITM-002: 150개/시간
(1, 6, 250, '2026-01-01'),  -- ITM-006: 250개/시간 (Mg, 경량)
-- DC-LINE-02 (650T): Auto/Industrial 품목
(2, 3, 40,  '2026-01-01'),  -- ITM-003: 40개/시간 (대형)
(2, 4, 25,  '2026-01-01'),  -- ITM-004: 25개/시간 (대형)
(2, 5, 120, '2026-01-01'),  -- ITM-005: 120개/시간
-- CNC-LINE-01
(3, 1, 200, '2026-01-01'),
(3, 2, 160, '2026-01-01'),
(3, 3, 35,  '2026-01-01'),
(3, 5, 100, '2026-01-01'),
-- CNC-LINE-02
(4, 4, 30,  '2026-01-01'),
(4, 6, 220, '2026-01-01'),
-- SURF-LINE-01
(5, 2, 300, '2026-01-01'),
(5, 4, 50,  '2026-01-01'),
(5, 6, 400, '2026-01-01'),
-- ASMB-LINE-01
(6, 5, 80,  '2026-01-01');

-- 품목 단가 마스터
INSERT INTO mst_item_price (item_id, price_usd, effective_from) VALUES
(1, 1.20, '2026-01-01'),
(2, 1.50, '2026-01-01'),
(3, 8.50, '2026-01-01'),
(4, 12.00,'2026-01-01'),
(5, 3.20, '2026-01-01'),
(6, 0.80, '2026-01-01');

-- 인력 단가 마스터 (직급×국적)
INSERT INTO mst_labor_rate (dept, grade, nationality, monthly_salary_usd, increase_rate, insurance_rate, meal_rate_usd, welfare_rate) VALUES
('Production', 'Operator',     'VN',        350.00, 0.05, 0.235, 50.00, 0.02),
('Production', 'Technician',   'VN',        550.00, 0.05, 0.235, 50.00, 0.02),
('Production', 'Engineer',     'Foreigner', 2800.00, 0.03, 0.10,  200.00, 0.05),
('Quality',    'Inspector',    'VN',        400.00, 0.05, 0.235, 50.00, 0.02),
('Admin',      'Staff',        'VN',        380.00, 0.05, 0.235, 50.00, 0.02),
('Management', 'Manager',      'Foreigner', 4000.00, 0.03, 0.10,  200.00, 0.05);

-- ============================================
-- 테스트용 계획 버전 + 고정인원 계획
-- ============================================

-- 테스트용 연간 계획 버전 (2026년)
INSERT INTO plan_version (id, version_type, version_name, status, year, description, created_by) VALUES
(1, 'annual', '2026년 연간사업계획 v1', 'draft', 2026, 'E2E 테스트용 시드 데이터', 1);

-- 고정/기술직 인원 계획 (12개월, 2개 부서×2개 등급 = 12행)
INSERT INTO plan_labor_fixed (version_id, dept, grade, nationality, year, month, headcount, cost_usd) VALUES
-- 생산부 외국인 엔지니어 (월 2명)
(1, 'Production', 'Engineer', 'Foreigner', 2026, 1, 2, 6400.00),
(1, 'Production', 'Engineer', 'Foreigner', 2026, 2, 2, 6400.00),
(1, 'Production', 'Engineer', 'Foreigner', 2026, 3, 2, 6400.00),
(1, 'Production', 'Engineer', 'Foreigner', 2026, 4, 2, 6400.00),
(1, 'Production', 'Engineer', 'Foreigner', 2026, 5, 2, 6400.00),
(1, 'Production', 'Engineer', 'Foreigner', 2026, 6, 2, 6400.00),
(1, 'Production', 'Engineer', 'Foreigner', 2026, 7, 3, 9600.00),
(1, 'Production', 'Engineer', 'Foreigner', 2026, 8, 3, 9600.00),
(1, 'Production', 'Engineer', 'Foreigner', 2026, 9, 3, 9600.00),
(1, 'Production', 'Engineer', 'Foreigner', 2026, 10, 3, 9600.00),
(1, 'Production', 'Engineer', 'Foreigner', 2026, 11, 3, 9600.00),
(1, 'Production', 'Engineer', 'Foreigner', 2026, 12, 3, 9600.00),
-- 관리부 매니저 (월 1명)
(1, 'Management', 'Manager', 'Foreigner', 2026, 1, 1, 4200.00),
(1, 'Management', 'Manager', 'Foreigner', 2026, 2, 1, 4200.00),
(1, 'Management', 'Manager', 'Foreigner', 2026, 3, 1, 4200.00),
(1, 'Management', 'Manager', 'Foreigner', 2026, 4, 1, 4200.00),
(1, 'Management', 'Manager', 'Foreigner', 2026, 5, 1, 4200.00),
(1, 'Management', 'Manager', 'Foreigner', 2026, 6, 1, 4200.00),
(1, 'Management', 'Manager', 'Foreigner', 2026, 7, 1, 4200.00),
(1, 'Management', 'Manager', 'Foreigner', 2026, 8, 1, 4200.00),
(1, 'Management', 'Manager', 'Foreigner', 2026, 9, 1, 4200.00),
(1, 'Management', 'Manager', 'Foreigner', 2026, 10, 1, 4200.00),
(1, 'Management', 'Manager', 'Foreigner', 2026, 11, 1, 4200.00),
(1, 'Management', 'Manager', 'Foreigner', 2026, 12, 1, 4200.00);

-- ============================================
-- SEQUENCE RESYNC (명시적 ID 시드 후 시퀀스 보정)
-- 위 테이블들은 명시적 id로 시드되어 SERIAL 시퀀스가 1에 머문다.
-- 보정하지 않으면 API의 첫 INSERT가 id=1 중복 PK로 실패한다.
-- pg_get_serial_sequence로 시퀀스명을 동적 조회하고, 빈 테이블은
-- COALESCE(...,1)+is_called=false로 안전 처리(멱등).
-- ============================================
SELECT setval(pg_get_serial_sequence('mst_process', 'id'),     COALESCE((SELECT MAX(id) FROM mst_process), 1),     (SELECT MAX(id) FROM mst_process) IS NOT NULL);
SELECT setval(pg_get_serial_sequence('mst_material', 'id'),    COALESCE((SELECT MAX(id) FROM mst_material), 1),    (SELECT MAX(id) FROM mst_material) IS NOT NULL);
SELECT setval(pg_get_serial_sequence('mst_customer', 'id'),    COALESCE((SELECT MAX(id) FROM mst_customer), 1),    (SELECT MAX(id) FROM mst_customer) IS NOT NULL);
SELECT setval(pg_get_serial_sequence('mst_item', 'id'),        COALESCE((SELECT MAX(id) FROM mst_item), 1),        (SELECT MAX(id) FROM mst_item) IS NOT NULL);
SELECT setval(pg_get_serial_sequence('mst_workstation', 'id'), COALESCE((SELECT MAX(id) FROM mst_workstation), 1), (SELECT MAX(id) FROM mst_workstation) IS NOT NULL);
SELECT setval(pg_get_serial_sequence('plan_version', 'id'),    COALESCE((SELECT MAX(id) FROM plan_version), 1),    (SELECT MAX(id) FROM plan_version) IS NOT NULL);
