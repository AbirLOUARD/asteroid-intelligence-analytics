"""Publish the validated, compact Horizons tracks selected by dbt."""
import json
import math
import time
from datetime import timedelta
from pathlib import Path
import duckdb
import pandas as pd

AXES = ['julian_date_tdb','x_km','y_km','z_km','vx_km_s','vy_km_s','vz_km_s']
FEATURED = {(20099942,'2029-04-13'),(20367943,'2013-02-15'),(54339759,'2023-01-27')}


def save(path, obj):
    temp = path.with_suffix('.part')
    temp.write_text(json.dumps(obj, allow_nan=False, separators=(',',':')), encoding='utf8')
    temp.replace(path)


def check(rows, day, nominal):
    if len(rows) != 865:
        raise ValueError('Expected 865 samples')
    start = pd.Timestamp(day).to_julian_date()-1
    distances = []
    for i, row in enumerate(rows):
        if len(row)!=7 or not all(map(math.isfinite,row)) or abs(row[0]-start-i/288)>1e-8:
            raise ValueError(f'Invalid vector or time at {i}')
        distances.append(math.hypot(*row[1:4]))
    minimum = min(distances)
    if minimum <= 6371 or not 287 <= distances.index(minimum) <= 577:
        raise ValueError('Closest sample outside requested day or below surface')
    if abs(minimum-nominal)>max(2500,nominal*.03):
        raise ValueError('Check CAD vs Horizons distance')
    return round(minimum)


def publish(df, output, fetch, force=False):
    if df.empty:
        raise ValueError('Empty selection')
    folder = output/'tracks'
    folder.mkdir(parents=True,exist_ok=True)
    items, failed = {}, []
    for r in df.sort_values(['place','category']).itertuples():
        day = r.encounter.date()
        ident = int(r.asteroid_id)
        if (ident,str(day)) in FEATURED:
            continue
        key = f'{ident}-{day}'
        if key in items:
            items[key]['rank'][r.category] = r.place
            continue
        path = folder/(key+'.json')
        nominal = float(r.au)*149597870.7
        try:
            track = None
            if path.exists() and not force:
                try:
                    cached=json.loads(path.read_text())
                    check(cached['rows'],day,nominal)
                    if cached['id']==key and cached['solution']:
                        track=cached
                except (ValueError,KeyError,TypeError):
                    pass
            if track is None:
                frame=fetch(ident,r.designation,str(day-timedelta(days=1)),str(day+timedelta(days=2)))
                if not frame.asteroid_id.eq(ident).all() or frame.orbital_solution.nunique()!=1:
                    raise ValueError('Unexpected target or solution')
                track={'id':key,'solution':frame.orbital_solution.iloc[0],
                       'rows':frame[AXES].astype(float).values.tolist()}
            distance=check(track['rows'],day,nominal)
            save(path,track)
            name=r.fullname.split('(')[0].strip().removeprefix(r.designation).strip() or r.designation
            items[key]=dict(id=key,name=name,full=r.fullname,des=r.designation,date=str(day),
                            rank={r.category:r.place},speed=round(r.speed,2),km=distance,
                            diameter=None if pd.isna(r.diameter_km) else r.diameter_km,orbit=r.orbital_class)
        except Exception as exc:
            failed.append(key)
            print('Skipped',key,str(exc)[:140])
    manifest=output/'flybys.json'
    if not items or (failed and manifest.exists()):
        raise RuntimeError('Incomplete refresh. Previous index retained. Retry to fill missing tracks.')
    save(manifest,dict(asOf=str(df.as_of.iloc[0].date()),items=list(items.values())))
    print(f'{len(items)} published, {len(failed)} skipped')


if __name__=='__main__':
    import argparse
    from ingestion.horizons import fetch_trajectory
    from serving.config import DB_PATH, EXPORT_DIR
    parser=argparse.ArgumentParser()
    parser.add_argument('--force',action='store_true',help='Download even cached orbits')
    args=parser.parse_args()
    with duckdb.connect(str(DB_PATH),read_only=True) as conn:
        candidates=conn.execute('select * from gold.explorer_candidates').df()

    def get(*params):
        for attempt in range(3):
            try:
                return fetch_trajectory(*params)
            except Exception:
                if attempt==2:
                    raise
                time.sleep(3*(attempt+1))
    publish(candidates,EXPORT_DIR,get,args.force)
