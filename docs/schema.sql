--
-- PostgreSQL database dump
--

\restrict xn3EYLB74o9BIQvSVd9jQJBmO21AKdct4QWCzRJIZ8IaSlPlgaWwngv4dB4Njbf

-- Dumped from database version 17.12 (Debian 17.12-1.pgdg13+1)
-- Dumped by pg_dump version 17.12 (Debian 17.12-1.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: categories; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.categories (
    id bigint NOT NULL,
    name character varying(100) NOT NULL
);


ALTER TABLE public.categories OWNER TO postgres;

--
-- Name: categories_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.categories_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.categories_id_seq OWNER TO postgres;

--
-- Name: categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.categories_id_seq OWNED BY public.categories.id;


--
-- Name: expense_actions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.expense_actions (
    id bigint NOT NULL,
    claim_id bigint NOT NULL,
    actor_id bigint NOT NULL,
    action character varying(20) NOT NULL,
    from_status character varying(20) NOT NULL,
    to_status character varying(20) NOT NULL,
    reason text,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT chk_expense_actions_action CHECK (((action)::text = ANY ((ARRAY['submit'::character varying, 'approve'::character varying, 'reject'::character varying, 'return'::character varying])::text[]))),
    CONSTRAINT chk_expense_actions_from_status CHECK (((from_status)::text = ANY ((ARRAY['draft'::character varying, 'pending_manager'::character varying, 'pending_finance'::character varying, 'approved'::character varying, 'rejected'::character varying, 'returned'::character varying])::text[]))),
    CONSTRAINT chk_expense_actions_reason CHECK ((((action)::text <> ALL ((ARRAY['reject'::character varying, 'return'::character varying])::text[])) OR ((reason IS NOT NULL) AND (btrim(reason) <> ''::text)))),
    CONSTRAINT chk_expense_actions_to_status CHECK (((to_status)::text = ANY ((ARRAY['draft'::character varying, 'pending_manager'::character varying, 'pending_finance'::character varying, 'approved'::character varying, 'rejected'::character varying, 'returned'::character varying])::text[])))
);


ALTER TABLE public.expense_actions OWNER TO postgres;

--
-- Name: expense_actions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.expense_actions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.expense_actions_id_seq OWNER TO postgres;

--
-- Name: expense_actions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.expense_actions_id_seq OWNED BY public.expense_actions.id;


--
-- Name: expense_claims; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.expense_claims (
    id bigint NOT NULL,
    owner_id bigint NOT NULL,
    status character varying(20) DEFAULT 'draft'::character varying NOT NULL,
    total_amount numeric(12,2) DEFAULT '0'::numeric NOT NULL,
    submitted_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    CONSTRAINT chk_expense_claims_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'pending_manager'::character varying, 'pending_finance'::character varying, 'approved'::character varying, 'rejected'::character varying, 'returned'::character varying])::text[]))),
    CONSTRAINT chk_expense_claims_total_amount CHECK ((total_amount >= (0)::numeric))
);


ALTER TABLE public.expense_claims OWNER TO postgres;

--
-- Name: expense_claims_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.expense_claims_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.expense_claims_id_seq OWNER TO postgres;

--
-- Name: expense_claims_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.expense_claims_id_seq OWNED BY public.expense_claims.id;


--
-- Name: expense_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.expense_items (
    id bigint NOT NULL,
    claim_id bigint NOT NULL,
    category_id bigint NOT NULL,
    amount numeric(12,2) NOT NULL,
    expense_date date NOT NULL,
    description character varying(500) NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    CONSTRAINT chk_expense_items_amount CHECK ((amount > (0)::numeric))
);


ALTER TABLE public.expense_items OWNER TO postgres;

--
-- Name: expense_items_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.expense_items_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.expense_items_id_seq OWNER TO postgres;

--
-- Name: expense_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.expense_items_id_seq OWNED BY public.expense_items.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id bigint NOT NULL,
    name character varying(100) NOT NULL,
    email character varying(255) NOT NULL,
    role character varying(20) NOT NULL,
    manager_id bigint,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    CONSTRAINT chk_users_manager_id CHECK (((manager_id <> id) AND (((role)::text <> 'employee'::text) OR (manager_id IS NOT NULL)))),
    CONSTRAINT chk_users_role CHECK (((role)::text = ANY ((ARRAY['employee'::character varying, 'manager'::character varying, 'finance'::character varying])::text[])))
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: categories id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categories ALTER COLUMN id SET DEFAULT nextval('public.categories_id_seq'::regclass);


--
-- Name: expense_actions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expense_actions ALTER COLUMN id SET DEFAULT nextval('public.expense_actions_id_seq'::regclass);


--
-- Name: expense_claims id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expense_claims ALTER COLUMN id SET DEFAULT nextval('public.expense_claims_id_seq'::regclass);


--
-- Name: expense_items id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expense_items ALTER COLUMN id SET DEFAULT nextval('public.expense_items_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: expense_actions expense_actions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expense_actions
    ADD CONSTRAINT expense_actions_pkey PRIMARY KEY (id);


--
-- Name: expense_claims expense_claims_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expense_claims
    ADD CONSTRAINT expense_claims_pkey PRIMARY KEY (id);


--
-- Name: expense_items expense_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expense_items
    ADD CONSTRAINT expense_items_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: idx_categories_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_categories_name ON public.categories USING btree (name);


--
-- Name: idx_expense_actions_actor_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_expense_actions_actor_id ON public.expense_actions USING btree (actor_id);


--
-- Name: idx_expense_actions_claim_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_expense_actions_claim_created ON public.expense_actions USING btree (claim_id, created_at);


--
-- Name: idx_expense_claims_owner_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_expense_claims_owner_status ON public.expense_claims USING btree (owner_id, status);


--
-- Name: idx_expense_claims_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_expense_claims_status ON public.expense_claims USING btree (status);


--
-- Name: idx_expense_items_category_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_expense_items_category_id ON public.expense_items USING btree (category_id);


--
-- Name: idx_expense_items_claim_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_expense_items_claim_id ON public.expense_items USING btree (claim_id);


--
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_users_email ON public.users USING btree (email);


--
-- Name: idx_users_manager_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_manager_id ON public.users USING btree (manager_id);


--
-- Name: expense_actions fk_expense_actions_actor; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expense_actions
    ADD CONSTRAINT fk_expense_actions_actor FOREIGN KEY (actor_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: expense_actions fk_expense_actions_claim; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expense_actions
    ADD CONSTRAINT fk_expense_actions_claim FOREIGN KEY (claim_id) REFERENCES public.expense_claims(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: expense_items fk_expense_claims_items; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expense_items
    ADD CONSTRAINT fk_expense_claims_items FOREIGN KEY (claim_id) REFERENCES public.expense_claims(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: expense_claims fk_expense_claims_owner; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expense_claims
    ADD CONSTRAINT fk_expense_claims_owner FOREIGN KEY (owner_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: expense_items fk_expense_items_category; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.expense_items
    ADD CONSTRAINT fk_expense_items_category FOREIGN KEY (category_id) REFERENCES public.categories(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: users fk_users_manager; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT fk_users_manager FOREIGN KEY (manager_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--

\unrestrict xn3EYLB74o9BIQvSVd9jQJBmO21AKdct4QWCzRJIZ8IaSlPlgaWwngv4dB4Njbf

