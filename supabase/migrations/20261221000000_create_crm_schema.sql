CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text,
  role text NOT NULL DEFAULT 'admin' CHECK (role = 'admin'),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active = true
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.bootstrap_crm_admin(p_email text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  SELECT id
  INTO v_user_id
  FROM auth.users
  WHERE lower(email) = lower(btrim(p_email))
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No Supabase Auth user exists for email %', p_email;
  END IF;

  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    role,
    is_active
  )
  SELECT
    id,
    email,
    COALESCE(raw_user_meta_data ->> 'full_name', split_part(email, '@', 1)),
    'admin',
    true
  FROM auth.users
  WHERE auth.users.id = v_user_id
  ON CONFLICT (id) DO UPDATE
  SET
    email = excluded.email,
    role = 'admin',
    is_active = true,
    updated_at = now();

  RETURN v_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.bootstrap_crm_admin(text) FROM PUBLIC, anon, authenticated;

CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT extensions.gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL UNIQUE,
  alternate_phone text,
  email text,
  address text,
  city text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.motorcycles (
  id uuid PRIMARY KEY DEFAULT extensions.gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  make text NOT NULL,
  model text NOT NULL,
  registration_number text NOT NULL UNIQUE,
  engine_number text,
  chassis_number text,
  odometer integer NOT NULL DEFAULT 0 CHECK (odometer >= 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX motorcycles_customer_id_idx ON public.motorcycles(customer_id);
CREATE INDEX motorcycles_engine_number_idx ON public.motorcycles(engine_number);
CREATE INDEX motorcycles_chassis_number_idx ON public.motorcycles(chassis_number);

CREATE SEQUENCE public.job_card_number_seq;

CREATE OR REPLACE FUNCTION public.next_job_number()
RETURNS text
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    'JOB-' ||
    extract(year FROM now())::int::text ||
    '-' ||
    lpad(nextval('public.job_card_number_seq')::text, 5, '0');
$$;

REVOKE ALL ON FUNCTION public.next_job_number() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.next_job_number() TO authenticated;

CREATE TABLE public.job_cards (
  id uuid PRIMARY KEY DEFAULT extensions.gen_random_uuid(),
  job_number text NOT NULL UNIQUE DEFAULT public.next_job_number(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  motorcycle_id uuid NOT NULL REFERENCES public.motorcycles(id) ON DELETE RESTRICT,
  pickup_address text,
  pickup_date timestamptz,
  delivery_address text,
  delivery_date timestamptz,
  requested_work text NOT NULL,
  inspection_notes text,
  status text NOT NULL DEFAULT 'received'
    CHECK (status IN ('received', 'inspecting', 'quoted', 'approved', 'in_progress', 'ready', 'completed', 'cancelled')),
  estimated_expense numeric(12, 2) NOT NULL DEFAULT 0 CHECK (estimated_expense >= 0),
  actual_expense numeric(12, 2) NOT NULL DEFAULT 0 CHECK (actual_expense >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX job_cards_customer_id_idx ON public.job_cards(customer_id);
CREATE INDEX job_cards_motorcycle_id_idx ON public.job_cards(motorcycle_id);
CREATE INDEX job_cards_status_idx ON public.job_cards(status);
CREATE INDEX job_cards_created_at_idx ON public.job_cards(created_at DESC);

CREATE OR REPLACE FUNCTION public.validate_job_card_relationship()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.motorcycles
    WHERE id = NEW.motorcycle_id
      AND customer_id = NEW.customer_id
  ) THEN
    RAISE EXCEPTION 'Motorcycle % does not belong to customer %',
      NEW.motorcycle_id,
      NEW.customer_id;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER job_cards_validate_relationship
BEFORE INSERT OR UPDATE OF customer_id, motorcycle_id
ON public.job_cards
FOR EACH ROW
EXECUTE FUNCTION public.validate_job_card_relationship();

CREATE TABLE public.job_items (
  id uuid PRIMARY KEY DEFAULT extensions.gen_random_uuid(),
  job_card_id uuid NOT NULL REFERENCES public.job_cards(id) ON DELETE CASCADE,
  item_type text NOT NULL
    CHECK (item_type IN ('part', 'labour', 'maintenance', 'modification', 'pickup', 'delivery', 'other')),
  cost_type text NOT NULL DEFAULT 'estimated'
    CHECK (cost_type IN ('estimated', 'actual')),
  description text NOT NULL,
  quantity numeric(12, 2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price numeric(12, 2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  line_total numeric(12, 2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX job_items_job_card_id_idx ON public.job_items(job_card_id);
CREATE INDEX job_items_cost_type_idx ON public.job_items(cost_type);

CREATE TABLE public.payment_accounts (
  id uuid PRIMARY KEY DEFAULT extensions.gen_random_uuid(),
  name text NOT NULL UNIQUE,
  account_type text NOT NULL CHECK (account_type IN ('cash', 'bank')),
  bank_name text,
  account_title text,
  account_number text,
  iban text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX payment_accounts_active_idx ON public.payment_accounts(is_active);

CREATE TABLE public.invoice_number_counters (
  year integer PRIMARY KEY,
  last_number integer NOT NULL CHECK (last_number >= 0)
);

CREATE OR REPLACE FUNCTION public.next_invoice_number()
RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_year integer := extract(year FROM now())::int;
  v_number integer;
BEGIN
  INSERT INTO public.invoice_number_counters(year, last_number)
  VALUES (v_year, 1)
  ON CONFLICT (year) DO UPDATE
  SET last_number = public.invoice_number_counters.last_number + 1
  RETURNING last_number INTO v_number;

  RETURN 'PMB-' || v_year::text || '-' || lpad(v_number::text, 5, '0');
END;
$$;

REVOKE ALL ON FUNCTION public.next_invoice_number() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.next_invoice_number() TO authenticated;

CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT extensions.gen_random_uuid(),
  invoice_number text NOT NULL UNIQUE DEFAULT public.next_invoice_number(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  job_card_id uuid REFERENCES public.job_cards(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'issued', 'cancelled')),
  payment_status text NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'partially_paid', 'paid')),
  issue_date date NOT NULL DEFAULT current_date,
  due_date date,
  currency text NOT NULL DEFAULT 'PKR' CHECK (currency = 'PKR'),
  subtotal numeric(12, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  tax numeric(12, 2) NOT NULL DEFAULT 0 CHECK (tax >= 0),
  grand_total numeric(12, 2) NOT NULL DEFAULT 0 CHECK (grand_total >= 0),
  paid_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  outstanding_balance numeric(12, 2) NOT NULL DEFAULT 0 CHECK (outstanding_balance >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT invoices_due_date_after_issue CHECK (due_date IS NULL OR due_date >= issue_date)
);

CREATE INDEX invoices_customer_id_idx ON public.invoices(customer_id);
CREATE INDEX invoices_job_card_id_idx ON public.invoices(job_card_id);
CREATE INDEX invoices_status_idx ON public.invoices(status);
CREATE INDEX invoices_payment_status_idx ON public.invoices(payment_status);
CREATE INDEX invoices_issue_date_idx ON public.invoices(issue_date DESC);

CREATE TABLE public.invoice_items (
  id uuid PRIMARY KEY DEFAULT extensions.gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  item_type text NOT NULL
    CHECK (item_type IN ('part', 'labour', 'maintenance', 'modification', 'pickup', 'delivery', 'other')),
  description text NOT NULL,
  quantity numeric(12, 2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price numeric(12, 2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  discount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  tax_rate numeric(5, 2) NOT NULL DEFAULT 0 CHECK (tax_rate >= 0 AND tax_rate <= 100),
  line_subtotal numeric(12, 2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  tax_amount numeric(12, 2) GENERATED ALWAYS AS (
    (quantity * unit_price - discount) * tax_rate / 100
  ) STORED,
  line_total numeric(12, 2) GENERATED ALWAYS AS (
    (quantity * unit_price - discount) +
    ((quantity * unit_price - discount) * tax_rate / 100)
  ) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT invoice_items_discount_within_line CHECK (
    discount <= quantity * unit_price
  )
);

CREATE INDEX invoice_items_invoice_id_idx ON public.invoice_items(invoice_id);

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT extensions.gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE RESTRICT,
  account_id uuid NOT NULL REFERENCES public.payment_accounts(id) ON DELETE RESTRICT,
  amount numeric(12, 2) NOT NULL CHECK (amount > 0),
  payment_method text NOT NULL CHECK (payment_method IN ('cash', 'bank_transfer')),
  payment_date date NOT NULL DEFAULT current_date,
  transaction_reference text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payments_bank_reference_required CHECK (
    payment_method = 'cash' OR transaction_reference IS NOT NULL
  )
);

CREATE INDEX payments_invoice_id_idx ON public.payments(invoice_id);
CREATE INDEX payments_account_id_idx ON public.payments(account_id);
CREATE INDEX payments_payment_date_idx ON public.payments(payment_date DESC);
CREATE UNIQUE INDEX payments_transaction_reference_unique
ON public.payments(transaction_reference)
WHERE transaction_reference IS NOT NULL;

CREATE OR REPLACE FUNCTION public.validate_payment()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_grand_total numeric(12, 2);
  v_existing_paid numeric(12, 2);
  v_account_type text;
BEGIN
  SELECT grand_total
  INTO v_grand_total
  FROM public.invoices
  WHERE id = NEW.invoice_id;

  IF v_grand_total IS NULL THEN
    RAISE EXCEPTION 'Invoice % does not exist', NEW.invoice_id;
  END IF;

  SELECT account_type
  INTO v_account_type
  FROM public.payment_accounts
  WHERE id = NEW.account_id;

  IF v_account_type IS NULL THEN
    RAISE EXCEPTION 'Payment account % does not exist', NEW.account_id;
  END IF;

  IF (NEW.payment_method = 'cash' AND v_account_type <> 'cash')
    OR (NEW.payment_method = 'bank_transfer' AND v_account_type <> 'bank') THEN
    RAISE EXCEPTION 'Payment method does not match payment account type';
  END IF;

  SELECT COALESCE(sum(amount), 0)
  INTO v_existing_paid
  FROM public.payments
  WHERE invoice_id = NEW.invoice_id
    AND id <> NEW.id;

  IF v_existing_paid + NEW.amount > v_grand_total THEN
    RAISE EXCEPTION 'Payment exceeds the invoice outstanding balance';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_invoice_payment_totals(v_invoice_id uuid)
RETURNS void
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_paid numeric(12, 2);
BEGIN
  SELECT COALESCE(sum(amount), 0)
  INTO v_paid
  FROM public.payments
  WHERE invoice_id = v_invoice_id;

  UPDATE public.invoices
  SET
    paid_amount = v_paid,
    outstanding_balance = greatest(grand_total - v_paid, 0),
    payment_status = CASE
      WHEN v_paid = 0 THEN 'unpaid'
      WHEN v_paid >= grand_total THEN 'paid'
      ELSE 'partially_paid'
    END
  WHERE id = v_invoice_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_invoice_totals()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_invoice_id uuid;
BEGIN
  v_invoice_id := COALESCE(NEW.invoice_id, OLD.invoice_id);

  UPDATE public.invoices
  SET
    subtotal = COALESCE((
      SELECT sum(line_subtotal)
      FROM public.invoice_items
      WHERE invoice_id = v_invoice_id
    ), 0),
    discount = COALESCE((
      SELECT sum(discount)
      FROM public.invoice_items
      WHERE invoice_id = v_invoice_id
    ), 0),
    tax = COALESCE((
      SELECT sum(tax_amount)
      FROM public.invoice_items
      WHERE invoice_id = v_invoice_id
    ), 0),
    grand_total = COALESCE((
      SELECT sum(line_total)
      FROM public.invoice_items
      WHERE invoice_id = v_invoice_id
    ), 0)
  WHERE id = v_invoice_id;

  PERFORM public.sync_invoice_payment_totals(v_invoice_id);
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_invoice_payment_totals_after_write()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  PERFORM public.sync_invoice_payment_totals(
    COALESCE(NEW.invoice_id, OLD.invoice_id)
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER payments_validate_before_write
BEFORE INSERT OR UPDATE
ON public.payments
FOR EACH ROW
EXECUTE FUNCTION public.validate_payment();

CREATE TRIGGER payments_sync_after_write
AFTER INSERT OR UPDATE OR DELETE
ON public.payments
FOR EACH ROW
EXECUTE FUNCTION public.sync_invoice_payment_totals_after_write();

CREATE TRIGGER invoice_items_sync_after_write
AFTER INSERT OR UPDATE OR DELETE
ON public.invoice_items
FOR EACH ROW
EXECUTE FUNCTION public.sync_invoice_totals();

CREATE TABLE public.business_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name text NOT NULL,
  address text,
  phone text,
  email text,
  logo_url text,
  invoice_footer text,
  currency text NOT NULL DEFAULT 'PKR' CHECK (currency = 'PKR'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER profiles_set_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER customers_set_updated_at
BEFORE UPDATE ON public.customers
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER motorcycles_set_updated_at
BEFORE UPDATE ON public.motorcycles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER job_cards_set_updated_at
BEFORE UPDATE ON public.job_cards
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER job_items_set_updated_at
BEFORE UPDATE ON public.job_items
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER payment_accounts_set_updated_at
BEFORE UPDATE ON public.payment_accounts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER invoices_set_updated_at
BEFORE UPDATE ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER invoice_items_set_updated_at
BEFORE UPDATE ON public.invoice_items
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER payments_set_updated_at
BEFORE UPDATE ON public.payments
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER business_settings_set_updated_at
BEFORE UPDATE ON public.business_settings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.motorcycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_own_select
ON public.profiles
FOR SELECT
USING ((SELECT auth.uid()) = id);

CREATE POLICY profiles_own_update
ON public.profiles
FOR UPDATE
USING ((SELECT auth.uid()) = id)
WITH CHECK (
  (SELECT auth.uid()) = id
  AND role = 'admin'
  AND is_active = true
);

CREATE POLICY profiles_admin_all
ON public.profiles
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY customers_admin_all
ON public.customers
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY motorcycles_admin_all
ON public.motorcycles
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY job_cards_admin_all
ON public.job_cards
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY job_items_admin_all
ON public.job_items
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY payment_accounts_admin_all
ON public.payment_accounts
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY invoices_admin_all
ON public.invoices
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY invoice_items_admin_all
ON public.invoice_items
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY payments_admin_all
ON public.payments
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY business_settings_admin_all
ON public.business_settings
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.profiles,
  public.customers,
  public.motorcycles,
  public.job_cards,
  public.job_items,
  public.payment_accounts,
  public.invoices,
  public.invoice_items,
  public.payments,
  public.business_settings
TO authenticated;

REVOKE ALL ON public.invoice_number_counters FROM PUBLIC, anon, authenticated;
