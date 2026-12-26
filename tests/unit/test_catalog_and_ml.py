import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

def test_catalog_minimum_100_verified():
    cat = json.loads((ROOT / 'ml' / 'datasets' / 'catalog.json').read_text(encoding='utf-8'))
    assert cat['total_tracks'] >= 100
    assert len(cat['tracks']) == cat['total_tracks']
    assert all(t['verified_playable'] is True for t in cat['tracks'])
    assert all(t['audio_url'].startswith('https://api.audius.co/v1/tracks/') for t in cat['tracks'])
    assert all(t['duration'] >= 45 for t in cat['tracks'])

def test_ml_metrics_artifacts_valid():
    m = json.loads((ROOT / 'ml' / 'models' / 'evaluation_metrics.json').read_text(encoding='utf-8'))
    assert len(m['models']) == 4
    pop = next(x for x in m['models'] if 'Popularity' in x['model'])
    cb = next(x for x in m['models'] if 'Content-Based' in x['model'])
    hy = next(x for x in m['models'] if 'Hybrid' in x['model'])
    assert cb['precision_at_k'] > pop['precision_at_k']
    assert hy['catalog_coverage'] > 0.80
    assert hy['intra_list_diversity'] > cb['intra_list_diversity']
    assert 'synthetic' in m['data_disclosure'].lower()

def test_sql_schema_has_rls_on_all_tables():
    sql = (ROOT / 'supabase' / 'migrations' / '001_sonicwave_schema.sql').read_text(encoding='utf-8')
    assert 'ENABLE ROW LEVEL SECURITY' in sql
    assert 'is_admin()' in sql
    assert 'CREATE TABLE IF NOT EXISTS public.tracks' in sql
    assert 'CREATE TABLE IF NOT EXISTS public.listening_rooms' in sql
    seed = (ROOT / 'supabase' / 'seed' / '001_seed_catalog.sql').read_text(encoding='utf-8')
    assert 'INSERT INTO public.tracks' in seed
