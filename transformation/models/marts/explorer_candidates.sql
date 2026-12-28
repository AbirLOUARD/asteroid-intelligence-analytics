{{ config(enabled=var('explorer_catalog', false), schema='gold', materialized='table') }}
with events as (
    select des, cast(jd as double) as epoch, cast(dist as double) as au,
           cast(v_rel as double) as speed, strptime(cd,'%Y-%b-%d %H:%M') as encounter
    from bronze.raw_close_approaches
    union
    select des, cast(jd as double), cast(dist as double), cast(v_rel as double),
           strptime(cd,'%Y-%b-%d %H:%M') from bronze.raw_future_close_approaches
), catalog as (
    select spkid as asteroid_id, trim(pdes) as designation, trim(full_name) as fullname,
           try_cast(diameter as double) as diameter_km, class as orbital_class, events.*,
           current_date as as_of
    from events join bronze.raw_asteroids on trim(des)=trim(pdes)
    where au*149597870.7 > 6371
), ranked as (
    select *, 'Closest' as category, row_number() over(order by au,epoch,des) as place from catalog where encounter::date <= as_of
    union all
    select *, 'Upcoming', row_number() over(order by epoch,des) from catalog where encounter::date > as_of
    union all
    select *, 'Fastest', row_number() over(order by speed desc,epoch,des) from catalog where speed is not null
    union all
    select *, 'Largest', row_number() over(order by diameter_km desc,epoch,des) from (
        select * from catalog where diameter_km > 0
        qualify row_number() over(partition by asteroid_id order by au,epoch)=1
    )
)
select * from ranked where place<=10 order by place,category
