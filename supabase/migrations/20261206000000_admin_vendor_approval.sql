CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

ALTER POLICY "Enable select for authenticated users only" ON public.vendor_applications
    USING ((SELECT auth.uid()) = user_id);

ALTER POLICY "Enable insert for authenticated users only" ON public.vendor_applications
    WITH CHECK (
        (SELECT auth.uid()) = user_id
        AND status = 'submitted'
        AND reviewed_at IS NULL
        AND rejected_reason IS NULL
    );

REVOKE ALL ON public.vendor_applications FROM anon, authenticated;
GRANT SELECT ON public.vendor_applications TO authenticated;
GRANT INSERT (user_id, market_id, description) ON public.vendor_applications TO authenticated;

REVOKE ALL ON SEQUENCE public.vendor_applications_id_seq FROM anon, authenticated;
GRANT USAGE ON SEQUENCE public.vendor_applications_id_seq TO authenticated;

DROP POLICY "Enable update for authenticated users only" ON public.vendors;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.vendors FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.vendors_id_seq FROM anon, authenticated;

CREATE INDEX vendor_applications_user_id_status_idx
    ON public.vendor_applications (user_id, status);

CREATE INDEX vendors_user_id_idx ON public.vendors (user_id);

CREATE FUNCTION public.prevent_duplicate_vendor_application()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF (SELECT auth.uid()) IS NOT NULL AND (SELECT auth.uid()) <> NEW.user_id THEN
        RAISE EXCEPTION 'You can only submit your own vendor application.' USING ERRCODE = '42501';
    END IF;

    PERFORM 1 FROM public.users WHERE user_id = NEW.user_id FOR UPDATE;

    IF EXISTS (
        SELECT 1
        FROM public.vendor_applications
        WHERE user_id = NEW.user_id AND status IN ('submitted', 'approved')
    ) THEN
        RAISE EXCEPTION 'You already have a pending or approved vendor application.' USING ERRCODE = '23505';
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_duplicate_vendor_application()
    FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER prevent_duplicate_vendor_application
    BEFORE INSERT ON public.vendor_applications
    FOR EACH ROW
    WHEN (NEW.status IN ('submitted', 'approved'))
    EXECUTE FUNCTION public.prevent_duplicate_vendor_application();

CREATE FUNCTION public.admin_vendor_session(p_actor uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM auth.users
        WHERE id = p_actor
          AND raw_app_meta_data ->> 'palenque_role' = 'admin'
          AND deleted_at IS NULL
          AND (banned_until IS NULL OR banned_until <= now())
    );
$$;

CREATE FUNCTION public.admin_vendor_applications(
    p_actor uuid,
    p_status text,
    p_search text,
    p_page integer,
    p_suggestions boolean
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    search_term text := lower(btrim(coalesce(p_search, '')));
    page_size constant integer := 12;
    minimum_score constant real := 0.48;
    result jsonb;
BEGIN
    IF NOT public.admin_vendor_session(p_actor) THEN
        RAISE EXCEPTION 'Administrator access is required.' USING ERRCODE = '42501';
    END IF;

    IF p_status IS NULL OR p_status NOT IN ('all', 'submitted', 'approved', 'rejected')
        OR p_page IS NULL OR p_page NOT BETWEEN 1 AND 1000000
        OR char_length(search_term) > 120 THEN
        RAISE EXCEPTION 'Invalid application list filters.' USING ERRCODE = '22023';
    END IF;

    WITH application_rows AS (
        SELECT
            application.id,
            application.status,
            application.created_at,
            application.reviewed_at,
            application.description,
            application.rejected_reason,
            nullif(btrim(concat_ws(' ', applicant.first_name, applicant.last_name)), '') AS applicant_name,
            applicant.phone,
            applicant.email,
            applicant.birth_date,
            market.name AS market_name
        FROM public.vendor_applications AS application
        JOIN public.users AS applicant ON applicant.user_id = application.user_id
        JOIN public.markets AS market ON market.id = application.market_id
        WHERE p_status = 'all' OR application.status::text = p_status
    ),
    scored AS (
        SELECT
            application_rows.id,
            application_rows.status,
            application_rows.created_at,
            application_rows.applicant_name,
            application_rows.market_name,
            search_term = '' OR strpos(
                lower(concat_ws(
                    ' ', application_rows.applicant_name, application_rows.market_name,
                    '#' || application_rows.id, application_rows.id,
                    application_rows.phone, application_rows.email, application_rows.birth_date,
                    application_rows.description, application_rows.status,
                    application_rows.created_at, application_rows.reviewed_at,
                    application_rows.rejected_reason
                )),
                search_term
            ) > 0 AS exact_match,
            best_label.label,
            best_label.score
        FROM application_rows
        LEFT JOIN LATERAL (
            SELECT candidate.label, rank.score
            FROM (
                VALUES (application_rows.applicant_name), (application_rows.market_name)
            ) AS candidate(label)
            CROSS JOIN LATERAL (
                SELECT CASE
                    WHEN lower(candidate.label) = search_term THEN 2::real
                    WHEN strpos(lower(candidate.label), search_term) > 0 THEN 1::real
                    WHEN char_length(search_term) >= 3 THEN greatest(
                        extensions.similarity(search_term, lower(candidate.label)),
                        extensions.strict_word_similarity(search_term, lower(candidate.label))
                    )
                    ELSE 0::real
                END AS score
            ) AS rank
            WHERE search_term <> '' AND candidate.label IS NOT NULL
                AND rank.score >= minimum_score
            ORDER BY rank.score DESC, candidate.label
            LIMIT 1
        ) AS best_label ON true
    ),
    match_state AS (
        SELECT coalesce(bool_or(exact_match), false) AS has_exact_match FROM scored
    ),
    matches AS (
        SELECT scored.*,
            CASE WHEN match_state.has_exact_match THEN 0 ELSE coalesce(score, 0) END AS sort_score
        FROM scored
        CROSS JOIN match_state
        WHERE exact_match OR (NOT match_state.has_exact_match AND score IS NOT NULL)
    ),
    application_page AS (
        SELECT *
        FROM matches
        ORDER BY sort_score DESC, created_at DESC, id DESC
        LIMIT page_size OFFSET ((p_page - 1) * page_size)
    ),
    counted AS (
        SELECT jsonb_build_object(
            'all', count(*),
            'submitted', count(*) FILTER (WHERE status = 'submitted'),
            'approved', count(*) FILTER (WHERE status = 'approved'),
            'rejected', count(*) FILTER (WHERE status = 'rejected')
        ) AS counts
        FROM public.vendor_applications
    ),
    suggestions AS (
        SELECT label, max(score) AS score
        FROM scored
        WHERE p_suggestions AND label IS NOT NULL
        GROUP BY label
        ORDER BY score DESC, label
        LIMIT 5
    )
    SELECT jsonb_build_object(
        'applications', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                'id', id,
                'applicant_name', applicant_name,
                'market_name', market_name,
                'status', status,
                'created_at', created_at AT TIME ZONE 'UTC'
            ) ORDER BY sort_score DESC, created_at DESC, id DESC)
            FROM application_page
        ), '[]'::jsonb),
        'total', (SELECT count(*) FROM matches),
        'counts', counted.counts,
        'suggested_query', CASE WHEN NOT match_state.has_exact_match THEN (
            SELECT label FROM matches
            ORDER BY sort_score DESC, created_at DESC, id DESC LIMIT 1
        ) END,
        'suggestions', coalesce((
            SELECT jsonb_agg(label ORDER BY score DESC, label) FROM suggestions
        ), '[]'::jsonb)
    )
    INTO result
    FROM counted CROSS JOIN match_state;

    RETURN result;
END;
$$;

CREATE FUNCTION public.admin_vendor_application(p_actor uuid, p_application_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    result jsonb;
BEGIN
    IF NOT public.admin_vendor_session(p_actor) THEN
        RAISE EXCEPTION 'Administrator access is required.' USING ERRCODE = '42501';
    END IF;

    SELECT jsonb_build_object(
        'id', application.id,
        'applicant_name', nullif(btrim(concat_ws(' ', applicant.first_name, applicant.last_name)), ''),
        'market_name', market.name,
        'status', application.status,
        'created_at', application.created_at AT TIME ZONE 'UTC',
        'phone', applicant.phone,
        'email', applicant.email,
        'birth_date', applicant.birth_date,
        'description', application.description,
        'reviewed_at', application.reviewed_at AT TIME ZONE 'UTC',
        'rejected_reason', application.rejected_reason
    )
    INTO result
    FROM public.vendor_applications AS application
    JOIN public.users AS applicant ON applicant.user_id = application.user_id
    JOIN public.markets AS market ON market.id = application.market_id
    WHERE application.id = p_application_id;

    RETURN result;
END;
$$;

CREATE FUNCTION public.approve_vendor_application(p_actor uuid, p_application_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    application public.vendor_applications%ROWTYPE;
    vendor public.vendors%ROWTYPE;
    applicant_id uuid;
    applicant_status public.status_enum;
    reviewed_at_utc timestamp := transaction_timestamp() AT TIME ZONE 'UTC';
BEGIN
    IF NOT public.admin_vendor_session(p_actor) THEN
        RAISE EXCEPTION 'Administrator access is required.' USING ERRCODE = '42501';
    END IF;

    SELECT user_id INTO applicant_id
    FROM public.vendor_applications
    WHERE id = p_application_id;

    SELECT status INTO applicant_status
    FROM public.users
    WHERE user_id = applicant_id
    FOR UPDATE;

    SELECT * INTO application
    FROM public.vendor_applications
    WHERE id = p_application_id AND user_id = applicant_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Vendor application not found.' USING ERRCODE = 'P0002';
    END IF;

    IF application.status = 'approved' THEN
        RETURN public.admin_vendor_application(p_actor, p_application_id);
    END IF;

    IF application.status <> 'submitted' OR applicant_status <> 'active' THEN
        RAISE EXCEPTION 'This vendor application can no longer be approved.' USING ERRCODE = '23514';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.vendor_applications
        WHERE user_id = applicant_id AND status = 'approved'
    ) THEN
        RAISE EXCEPTION 'This applicant already has an approved application.' USING ERRCODE = '23514';
    END IF;

    BEGIN
        SELECT * INTO STRICT vendor
        FROM public.vendors
        WHERE user_id = applicant_id
        FOR UPDATE;
    EXCEPTION
        WHEN no_data_found THEN
            vendor := NULL;
        WHEN too_many_rows THEN
            RAISE EXCEPTION 'This applicant has more than one vendor record.' USING ERRCODE = '23514';
    END;

    IF vendor.id IS NULL THEN
        INSERT INTO public.vendors (user_id, market_id, description, vendor_status, approved_at, updated_at)
        VALUES (applicant_id, application.market_id, application.description, 'approved', reviewed_at_utc, reviewed_at_utc);
    ELSIF vendor.vendor_status = 'suspended' THEN
        RAISE EXCEPTION 'This applicant has a suspended vendor account.' USING ERRCODE = '23514';
    ELSIF vendor.vendor_status = 'approved' THEN
        IF vendor.market_id <> application.market_id THEN
            RAISE EXCEPTION 'This applicant already has an approved vendor account at another market.' USING ERRCODE = '23514';
        END IF;
    ELSE
        UPDATE public.vendors
        SET market_id = application.market_id,
            description = application.description,
            vendor_status = 'approved',
            approved_at = reviewed_at_utc,
            updated_at = reviewed_at_utc
        WHERE id = vendor.id;
    END IF;

    UPDATE public.vendor_applications
    SET status = 'approved', reviewed_at = reviewed_at_utc, rejected_reason = NULL
    WHERE id = p_application_id;

    RETURN public.admin_vendor_application(p_actor, p_application_id);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_vendor_session(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_vendor_applications(uuid, text, text, integer, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_vendor_application(uuid, bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.approve_vendor_application(uuid, bigint) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.admin_vendor_session(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_vendor_applications(uuid, text, text, integer, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_vendor_application(uuid, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.approve_vendor_application(uuid, bigint) TO service_role;
