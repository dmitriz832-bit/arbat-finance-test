-- Additive only. Operational requests have no posting rights on the ledgers.
create schema os_work;
revoke all on schema os_work from public, anon, authenticated;
grant usage on schema os_work to authenticated;

create table os_work.inbox (
 id uuid primary key default gen_random_uuid(),
 author uuid not null,
 assignee uuid not null,
 employee text,
 desk text not null check (desk in ('owner','director','manager','accounts','stock','crew')),
 org text not null check (length(org) <= 160),
 source_kind text not null,
 source_id text not null check (length(source_id) between 1 and 600),
 subject text not null check(length(subject) between 1 and 160),
 instructions text not null check (length(instructions) between 1 and 1800),
 due date,
 state text not null default 'new' check(state in ('new','active','review','returned','done','cancelled')),
 lines jsonb,
 amounts jsonb,
 history jsonb not null default '[]',
 version integer not null default 1,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index os_inbox_by_author on os_work.inbox(author,updated_at desc);
create unique index os_inbox_one_open_issue on os_work.inbox(org,source_id) where source_kind='issue' and state in ('new','active','review','returned');
create index os_inbox_by_worker on os_work.inbox(assignee,employee,updated_at desc);
create index os_inbox_by_source on os_work.inbox(source_kind,source_id);
alter table os_work.inbox enable row level security;
revoke all on os_work.inbox from public,anon,authenticated;

-- The self-contained gateway can see the directory to verify recipients and
-- projectIssues to snapshot non-monetary quantities. No table grants to staff.
create function os_work.dispatch(op text, args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); staff public.staff_access%rowtype;
 recipient public.staff_access%rowtype; item os_work.inbox%rowtype;
 manage boolean; memo text:=btrim(coalesce(args->>'note','')); dst text;
 pack jsonb; catalog jsonb; reported jsonb; view_rows jsonb;
begin
 perform public.require_active_finance_session();
 select a.* into staff from public.staff_access a
 join public.allowed_emails e on lower(e.email)=lower(a.email) and e.enabled
  and e.role=a.role and e.employee_id is not distinct from a.employee_id
 where a.user_id=me and a.enabled;
 if me is null or not found then raise exception 'Нет доступа к заданиям'; end if;
 manage:=staff.role in ('admin','accountant');
 if op='list' then
   -- All open requests, plus the 100 most recent archived ones.
   with accessible as (
     select i.*, case when manage then coalesce(nullif(btrim(e.full_name),''),a.email) end recipient_name
     from os_work.inbox i
     left join public.staff_access a on a.user_id=i.assignee and a.employee_id is not distinct from i.employee
     left join public.allowed_emails e on e.email=a.email
     where staff.role='admin' or (manage and i.author=me) or
       (i.assignee=me and i.employee is not distinct from staff.employee_id)
   ), visible as (
     select * from accessible where state not in ('done','cancelled')
     union all (select * from accessible where state in ('done','cancelled') order by updated_at desc limit 100)
   )
   select coalesce(jsonb_agg(
    case when manage then to_jsonb(v)
    else to_jsonb(v)-array['author','assignee','employee','source_kind','source_id'] end
    order by v.updated_at desc),'[]'::jsonb) into view_rows from visible v;
   return view_rows;
 end if;
 if op='people' and manage then
   return coalesce((select jsonb_agg(jsonb_build_object('id',a.user_id,'name',
    coalesce(nullif(btrim(e.full_name),''),a.email),'role',a.role) order by e.full_name,a.email)
    from public.staff_access a join public.allowed_emails e on lower(e.email)=lower(a.email)
    and e.role=a.role and e.employee_id is not distinct from a.employee_id where e.enabled and a.enabled),'[]'::jsonb);
 end if;
 if length(memo)>1800 then raise exception 'Сократите комментарий'; end if;
 if op='create' and manage then
   select a.* into recipient from public.staff_access a join public.allowed_emails e
    on lower(e.email)=lower(a.email) and e.enabled and e.role=a.role
    and e.employee_id is not distinct from a.employee_id where a.user_id=(args->>'assignee')::uuid and a.enabled;
   if not found then raise exception 'У сотрудника нет активного доступа'; end if;
   if args->>'kind' not in ('route','cash','realizations','deals','expenses','costs','receipt','issue','calendar','workActs','labor','fixedAssets','loanContracts')
      then raise exception 'Проверьте документ'; end if;
   if args->>'kind'='issue' then
    select m.value,w.payload->'items' into pack,catalog from public.warehouse_state w
     cross join lateral jsonb_array_elements(w.payload->'projectIssues') m(value)
     where w.id='main' and m.value->>'id'=args->>'source' and m.value->>'org'=args->>'org'
      and not coalesce((m.value->>'closed')::boolean,false);
    if not found then raise exception 'Выдача закрыта или недоступна'; end if;
    select jsonb_agg(jsonb_build_object('name',coalesce(
       (select t.value->>'name' from jsonb_array_elements(catalog) t(value) where t.value->>'id'=l.value->>'itemId' limit 1),'Материал'),
       'itemId',l.value->>'itemId','fromCrew',coalesce((l.value->>'fromCrew')::numeric,0),
       'warehouseQty',coalesce((l.value->>'warehouseQty')::numeric,(l.value->>'issued')::numeric),
       'unit',(select t.value->>'unit' from jsonb_array_elements(catalog) t(value) where t.value->>'id'=l.value->>'itemId' limit 1),
       'issued',(l.value->>'issued')::numeric) order by l.idx)
      into item.lines from jsonb_array_elements(pack->'lines') with ordinality l(value,idx);
    if item.lines is null then raise exception 'Нет позиций в выдаче'; end if;
   end if;
   insert into os_work.inbox(id,author,assignee,employee,desk,org,source_kind,source_id,subject,instructions,due,lines)
    values((args->>'id')::uuid,me,recipient.user_id,recipient.employee_id,args->>'desk',coalesce(args->>'org',''),
     args->>'kind',args->>'source',btrim(args->>'subject'),memo,nullif(args->>'due','')::date,item.lines)
    returning * into item;
   return jsonb_build_object('id',item.id);
 end if;
 select * into item from os_work.inbox i where i.id=(args->>'id')::uuid and
    (staff.role='admin' or (manage and i.author=me) or (i.assignee=me and i.employee is not distinct from staff.employee_id)) for update;
 if not found or item.version is distinct from (args->>'version')::integer then
    raise exception 'Задание изменилось или недоступно. Обновите список'; end if;
 manage:=staff.role='admin' or (manage and item.author=me);
 if op='start' and me=item.assignee and item.state in ('new','returned') then dst:='active';
 elsif op='report' and me=item.assignee and item.state in ('active','new','returned') then
    dst:='review';
    if item.lines is not null then
      reported:=args->'amounts';
      if jsonb_typeof(reported) is distinct from 'array' or jsonb_array_length(reported)<>jsonb_array_length(item.lines)
       or exists(select from jsonb_array_elements(reported) with ordinality v(q,n)
          where jsonb_typeof(q)<>'number' or (q::text)::numeric<0 or (q::text)::numeric>(item.lines->(n::int-1)->>'issued')::numeric)
        then raise exception 'Проверьте фактический расход по каждой позиции'; end if;
    end if;
 elsif op='accept' and manage and item.state='review' then dst:='done';
 elsif op='return' and manage and item.state='review' then dst:='returned';
 elsif op='cancel' and manage and item.state not in ('done','cancelled') then dst:='cancelled';
 else raise exception 'Недоступное действие'; end if;
 if op in ('return','report','cancel') and memo='' then raise exception 'Добавьте комментарий'; end if;
 update os_work.inbox set state=dst,version=version+1,updated_at=now(),
    amounts=coalesce(reported,os_work.inbox.amounts),
    history=history||jsonb_build_array(jsonb_build_object('at',now(),'state',dst,'note',memo,'worker',me=item.assignee,'reported',reported))
    where id=item.id;
 return jsonb_build_object('id',item.id,'state',dst);
exception when unique_violation then
 raise exception 'Это задание уже создано. Проверьте открытые задания';
end $$;
revoke all on function os_work.dispatch(text,jsonb) from public,anon;
grant execute on function os_work.dispatch(text,jsonb) to authenticated;
create function public.arbat_inbox(op text, args jsonb default '{}') returns jsonb
language sql security invoker set search_path='' as $$select os_work.dispatch(op,args)$$;
revoke all on function public.arbat_inbox(text,jsonb) from public,anon;
grant execute on function public.arbat_inbox(text,jsonb) to authenticated;
