-- -----------------------------------------------------------------------------
-- POS/ERP System Comprehensive Schema (PostgreSQL)
-- Phase 1: Architecture + Database
-- -----------------------------------------------------------------------------

-- Create ENUMs for strict typing
CREATE TYPE user_role AS ENUM ('Admin', 'Cashier', 'Viewer');
CREATE TYPE customer_type AS ENUM ('Retail', 'Wholesale');
CREATE TYPE payment_method AS ENUM ('Cash', 'InstaPay', 'Visa');
CREATE TYPE invoice_status AS ENUM ('Completed', 'Hold', 'Cancelled');
CREATE TYPE ledger_transaction_type AS ENUM ('SALE', 'PURCHASE', 'RETURN', 'DAMAGE', 'ADJUSTMENT', 'STOCKTAKE', 'TRANSFER', 'OTHER');

-- 1. Users/Roles
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'Viewer',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Categories
CREATE TABLE categories (
    category_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Suppliers
CREATE TABLE suppliers (
    supplier_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    company VARCHAR(255),
    phone VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Products
CREATE TABLE products (
    product_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    barcode VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    category_id UUID REFERENCES categories(category_id) ON DELETE SET NULL,
    supplier_id UUID REFERENCES suppliers(supplier_id) ON DELETE SET NULL,
    cost_price DECIMAL(12, 2) NOT NULL CHECK (cost_price >= 0),
    wholesale_price DECIMAL(12, 2) NOT NULL CHECK (wholesale_price >= 0),
    retail_price DECIMAL(12, 2) NOT NULL CHECK (retail_price >= 0),
    quantity DECIMAL(12, 3) NOT NULL DEFAULT 0.000,
    min_stock_level DECIMAL(12, 3) NOT NULL DEFAULT 5.000,
    expiry_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_products_barcode ON products(barcode);
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_products_expiry ON products(expiry_date);

-- 5. Customers
CREATE TABLE customers (
    customer_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) UNIQUE,
    type customer_type NOT NULL DEFAULT 'Retail',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Shifts
CREATE TABLE shifts (
    shift_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cashier_id UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    end_time TIMESTAMP WITH TIME ZONE,
    opening_cash DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    expected_cash DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    actual_cash DECIMAL(12, 2),
    difference DECIMAL(12, 2) GENERATED ALWAYS AS (actual_cash - expected_cash) STORED,
    status VARCHAR(50) NOT NULL DEFAULT 'Open' -- Open, Closed
);
CREATE INDEX idx_shifts_cashier ON shifts(cashier_id);

-- 7. Sales/Invoices
CREATE TABLE sales (
    sale_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number VARCHAR(100) UNIQUE NOT NULL,
    shift_id UUID REFERENCES shifts(shift_id) ON DELETE RESTRICT,
    cashier_id UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    customer_id UUID REFERENCES customers(customer_id) ON DELETE SET NULL,
    subtotal DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    discount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    rounding DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    total DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    cogs_total DECIMAL(12, 2) NOT NULL DEFAULT 0.00, -- Cost of goods sold for profit calculation
    payment_method payment_method NOT NULL DEFAULT 'Cash',
    status invoice_status NOT NULL DEFAULT 'Completed',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_sales_invoice_number ON sales(invoice_number);
CREATE INDEX idx_sales_created_at ON sales(created_at);

-- 8. Sale Items
CREATE TABLE sale_items (
    sale_item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id UUID NOT NULL REFERENCES sales(sale_id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(product_id) ON DELETE RESTRICT,
    quantity DECIMAL(12, 3) NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(12, 2) NOT NULL CHECK (unit_price >= 0),
    cost_price DECIMAL(12, 2) NOT NULL CHECK (cost_price >= 0), -- Captured at time of sale
    total_price DECIMAL(12, 2) GENERATED ALWAYS AS (quantity * unit_price) STORED
);
CREATE INDEX idx_sale_items_sale_id ON sale_items(sale_id);

-- 9. Returns
CREATE TABLE returns (
    return_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id UUID NOT NULL REFERENCES sales(sale_id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    refund_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE return_items (
    return_item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_id UUID NOT NULL REFERENCES returns(return_id) ON DELETE CASCADE,
    sale_item_id UUID NOT NULL REFERENCES sale_items(sale_item_id) ON DELETE RESTRICT,
    product_id UUID NOT NULL REFERENCES products(product_id) ON DELETE RESTRICT,
    quantity DECIMAL(12, 3) NOT NULL CHECK (quantity > 0)
);

-- 10. Purchase Orders (Suppliers)
CREATE TABLE purchase_orders (
    po_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES suppliers(supplier_id) ON DELETE RESTRICT,
    created_by UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    status VARCHAR(50) NOT NULL DEFAULT 'Pending', -- Pending, Received, Partial
    expected_cost DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    received_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE purchase_order_items (
    po_item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    po_id UUID NOT NULL REFERENCES purchase_orders(po_id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(product_id) ON DELETE SET NULL, -- Can be null if new product
    ordered_quantity DECIMAL(12, 3) NOT NULL CHECK (ordered_quantity > 0),
    received_quantity DECIMAL(12, 3) DEFAULT 0.000,
    unit_cost DECIMAL(12, 2) NOT NULL CHECK (unit_cost >= 0)
);

-- 11. Inventory Ledger
CREATE TABLE inventory_ledger (
    ledger_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(product_id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    transaction_type ledger_transaction_type NOT NULL,
    quantity_before DECIMAL(12, 3) NOT NULL,
    quantity_change DECIMAL(12, 3) NOT NULL,
    quantity_after DECIMAL(12, 3) NOT NULL,
    reference_id UUID, -- Link to sale_id, return_id, po_id, etc.
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_inventory_ledger_product ON inventory_ledger(product_id);
CREATE INDEX idx_inventory_ledger_created_at ON inventory_ledger(created_at);

-- 12. Stock Adjustments (Damage, Expired, Missing)
CREATE TABLE stock_adjustments (
    adjustment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(product_id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    adjustment_type VARCHAR(50) NOT NULL, -- Damage, Expired, Missing, Correction
    quantity DECIMAL(12, 3) NOT NULL,
    cost_loss DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 13. Stocktakes
CREATE TABLE stocktakes (
    stocktake_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_by UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    status VARCHAR(50) NOT NULL DEFAULT 'In Progress', -- In Progress, Completed, Approved
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE stocktake_items (
    stocktake_item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stocktake_id UUID NOT NULL REFERENCES stocktakes(stocktake_id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(product_id) ON DELETE RESTRICT,
    expected_qty DECIMAL(12, 3) NOT NULL,
    counted_qty DECIMAL(12, 3) NOT NULL,
    difference DECIMAL(12, 3) GENERATED ALWAYS AS (counted_qty - expected_qty) STORED
);

-- 14. Expenses (Admin & Cashier)
CREATE TABLE expenses (
    expense_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    shift_id UUID REFERENCES shifts(shift_id) ON DELETE SET NULL, -- Null if Admin expense out of shift
    amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
    expense_type VARCHAR(100) NOT NULL, -- e.g., Cashier Drawer, Rent, Electricity
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 15. Customer Requests (Out of Stock / Missing Items)
CREATE TABLE customer_requests (
    request_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    item_name VARCHAR(255) NOT NULL,
    requested_qty DECIMAL(12, 3) NOT NULL,
    customer_info VARCHAR(255),
    status VARCHAR(50) NOT NULL DEFAULT 'Pending',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE wholesale_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cashier_id UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    phone VARCHAR(50) NOT NULL,
    name VARCHAR(255),
    status VARCHAR(50) NOT NULL DEFAULT 'Pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 16. Monthly Closings
CREATE TABLE monthly_closings (
    closing_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    closed_by UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    closing_month DATE NOT NULL UNIQUE, -- YYYY-MM-01 format
    total_sales DECIMAL(12, 2) NOT NULL,
    total_cogs DECIMAL(12, 2) NOT NULL,
    gross_profit DECIMAL(12, 2) NOT NULL,
    total_expenses DECIMAL(12, 2) NOT NULL,
    damage_loss DECIMAL(12, 2) NOT NULL,
    total_returns DECIMAL(12, 2) NOT NULL,
    net_profit DECIMAL(12, 2) NOT NULL,
    invoice_count INT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 17. Audit Logs
CREATE TABLE audit_logs (
    log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL, -- LOGIN, SALE, PRODUCT_EDIT, etc.
    entity_type VARCHAR(100), -- Table name
    entity_id UUID,
    old_value JSONB,
    new_value JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 18. Backups
CREATE TABLE backups (
    backup_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    triggered_by UUID REFERENCES users(user_id) ON DELETE SET NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'Pending', -- Success, Failed
    file_path TEXT,
    file_size_bytes BIGINT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

