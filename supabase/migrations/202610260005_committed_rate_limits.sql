begin;

-- Admission decisions return normally so denied requests can commit their counters.
create function guvenkent.consume_rate_limit(p_bucket text, p_limit integer, p_minute timestamptz)
returns boolean language sql set search_path = pg_catalog as $$
  insert into guvenkent.rate_limits as r (bucket, minute, hits)
  values (p_bucket, p_minute, 1)
  on conflict (bucket) do update
  set minute = greatest(r.minute, excluded.minute),
      hits = case when r.minute >= excluded.minute
        then least(r.hits, p_limit) + 1 else 1 end
  returning hits <= p_limit;
$$;

-- Legacy limits still protect successful operations inside their own transaction.
create or replace function guvenkent.throttle(p_bucket text, p_limit integer)
returns void language plpgsql security definer set search_path = pg_catalog as $$
begin
  if not guvenkent.consume_rate_limit(p_bucket, p_limit, date_trunc('minute', clock_timestamp())) then
    raise exception 'Too many requests' using errcode = '54000';
  end if;
end;
$$;

create index rate_limits_minute_idx on guvenkent.rate_limits (minute);

create or replace function public.gk_api_throttle(p_scope text)
returns boolean language plpgsql security definer set search_path = pg_catalog as $$
declare
  request_minute timestamptz := date_trunc('minute', clock_timestamp());
begin
  if p_scope is null or (p_scope <> 'join' and p_scope !~ '^session:[a-f0-9]{64}$') then
    raise exception 'Invalid throttle scope' using errcode = '22023';
  end if;
  if not guvenkent.consume_rate_limit('edge-global', 600, request_minute) then
    return false;
  end if;
  -- Bound cleanup even when no student action succeeds.
  delete from guvenkent.rate_limits
  where bucket in (
    select bucket from guvenkent.rate_limits
    where minute < request_minute - interval '1 day'
    order by minute limit 32 for update skip locked
  );
  if p_scope = 'join' then
    return guvenkent.consume_rate_limit('edge-join', 60, request_minute);
  end if;
  return guvenkent.consume_rate_limit('edge:' || p_scope, 180, request_minute);
end;
$$;

-- Keep the existing authorization and mutation logic behind private entry points.
alter function public.gk_create_class(text) set schema guvenkent;
alter function public.gk_manage_class(uuid,text) set schema guvenkent;
revoke all on function guvenkent.gk_create_class(text), guvenkent.gk_manage_class(uuid,text)
  from public, anon, authenticated, service_role;

create function public.gk_create_class(p_label text)
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare
  teacher uuid := guvenkent.require_teacher();
begin
  if not guvenkent.consume_rate_limit(
    'teacher-request:' || teacher, 30, date_trunc('minute', clock_timestamp())
  ) then
    return jsonb_build_object('errorCode', 429);
  end if;
  begin
    return guvenkent.gk_create_class(p_label);
  exception
    when raise_exception or not_null_violation or check_violation then
      return jsonb_build_object('errorCode', 400);
    when sqlstate '54000' then
      return jsonb_build_object('errorCode', 429);
  end;
end;
$$;

create function public.gk_manage_class(p_class uuid, p_action text)
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare
  teacher uuid := guvenkent.require_teacher();
begin
  if not guvenkent.consume_rate_limit(
    'teacher-request:' || teacher, 30, date_trunc('minute', clock_timestamp())
  ) then
    return jsonb_build_object('errorCode', 429);
  end if;
  if p_class is null then
    return jsonb_build_object('errorCode', 400);
  end if;
  begin
    return guvenkent.gk_manage_class(p_class, p_action);
  exception
    when insufficient_privilege then
      return jsonb_build_object('errorCode', 403);
    when raise_exception then
      return jsonb_build_object('errorCode', 400);
    when sqlstate '54000' then
      return jsonb_build_object('errorCode', 429);
  end;
end;
$$;

revoke all on all functions in schema guvenkent from public, anon, authenticated, service_role;
revoke all on function public.gk_api_throttle(text) from public, anon, authenticated;
grant execute on function public.gk_api_throttle(text) to service_role;
revoke all on function public.gk_create_class(text), public.gk_manage_class(uuid,text),
  public.gk_my_classes(), public.gk_class_dashboard(uuid) from public, anon, authenticated, service_role;
grant execute on function public.gk_create_class(text), public.gk_manage_class(uuid,text),
  public.gk_my_classes(), public.gk_class_dashboard(uuid) to authenticated;

-- Preserve teacher ownership policies while keeping capabilities and internal seeds private.
revoke select on guvenkent.classes, guvenkent.assessment_attempts from authenticated;
grant select (id, teacher_id, label, join_enabled, join_expires_at, created_at, archived_at)
  on guvenkent.classes to authenticated;
grant select (id, student_id, question_bank_version, started_at, finished_at, final_score, status)
  on guvenkent.assessment_attempts to authenticated;

commit;
