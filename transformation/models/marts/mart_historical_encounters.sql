{{ config(enabled=var('historical_encounters', false), schema='gold', materialized='table') }}
with vectors as (
    select * exclude (calendar_date_tdb) replace (
        julian_date_tdb::double as julian_date_tdb,
        x_km::double as x_km, y_km::double as y_km, z_km::double as z_km,
        vx_km_s::double as vx_km_s, vy_km_s::double as vy_km_s, vz_km_s::double as vz_km_s
    ),
    strptime(substr(calendar_date_tdb,6,20), '%Y-%b-%d %H:%M:%S') as trajectory_at_tdb
    from bronze.raw_historical_encounters
), states as (
    select *,
        sqrt(x_km^2+y_km^2+z_km^2) as distance_km,
        sqrt(vx_km_s^2+vy_km_s^2+vz_km_s^2) as velocity_km_s,
        (x_km*vx_km_s+y_km*vy_km_s+z_km*vz_km_s)/distance_km as radial_velocity_km_s
    from vectors
)
select *, distance_km-6371 as altitude_km, distance_km/384400 as distance_ld,
       velocity_km_s*3600 as velocity_km_h,
       if(radial_velocity_km_s<0,'approaching','receding') as movement_phase,
       row_number() over(partition by mission order by julian_date_tdb) as position_sequence,
       row_number() over(partition by mission order by distance_km,julian_date_tdb)=1 as is_closest_sample
from states
