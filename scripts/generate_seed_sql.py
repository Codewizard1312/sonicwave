import json, re
with open("ml/datasets/catalog.json", "r", encoding="utf-8") as f:
    cat = json.load(f)
def esc(s):
    return str(s or "").replace("'", "''")
lines = ["-- SonicWave Verified Catalog Seed (generated from live Audius verification)"]
lines.append("INSERT INTO public.content_licenses (name, provider, license_url, allows_streaming, allows_offline_cache, requires_attribution) VALUES ('Audius Open Streaming', 'audius', 'https://audius.co/legal/terms-of-use', true, false, true) ON CONFLICT (name) DO NOTHING;")
for g in cat["genres"].keys():
    slug = re.sub(r"[^a-z0-9]+", "-", g.lower()).strip("-")[:40] or "other"
    lines.append(f"INSERT INTO public.genres (id, name, slug) VALUES ('gen_{slug}', '{esc(g)}', '{esc(slug)}') ON CONFLICT (id) DO NOTHING;")
for a in cat["artists"]:
    lines.append(f"INSERT INTO public.artists (id, source_id, name, handle, bio, avatar_url, primary_genre, is_verified, follower_count, track_count) VALUES ('{esc(a['id'])}','{esc(a['source_id'])}','{esc(a['name'])}','{esc(a['handle'])}','{esc(a['bio'][:300])}','{esc(a['avatar_url'])}','{esc(a['primary_genre'])}',{str(a['is_verified']).lower()},{a['follower_count']},{a['track_count']}) ON CONFLICT (id) DO NOTHING;")
for al in cat["albums"]:
    lines.append(f"INSERT INTO public.albums (id, title, artist_id, cover_url, cover_sm_url, genre, release_date, total_duration, track_count) VALUES ('{esc(al['id'])}','{esc(al['title'])}','{esc(al['artist_id'])}','{esc(al['cover_url'])}','{esc(al['cover_sm_url'])}','{esc(al['genre'])}','{esc(al['release_date'])}',{al['total_duration']},{al['track_count']}) ON CONFLICT (id) DO NOTHING;")
for t in cat["tracks"]:
    tags_sql = ("ARRAY[" + ",".join("'" + esc(x) + "'" for x in t.get("tags", [])[:6]) + "]::text[]") if t.get("tags") else "'{}'::text[]"
    lines.append(f"INSERT INTO public.tracks (id, source_id, title, artist_id, album_id, genre, mood, raw_mood, tags, duration, release_date, cover_url, cover_sm_url, audio_url, source_permalink, license_label, attribution, play_count, favorite_count, repost_count, is_downloadable, is_playable, description) VALUES ('{esc(t['id'])}','{esc(t['source_id'])}','{esc(t['title'])}','{esc(t['artist_id'])}','{esc(t['album_id'])}','{esc(t['genre'])}','{esc(t['mood'])}','{esc(t['raw_mood'])}',{tags_sql},{t['duration']},'{esc(t['release_date'])}','{esc(t['cover_url'])}','{esc(t['cover_sm_url'])}','{esc(t['audio_url'])}','{esc(t['source_permalink'])}','{esc(t['license'])}','{esc(t['attribution'])}',{t['play_count']},{t['favorite_count']},{t['repost_count']},{str(t['is_downloadable']).lower()},true,'{esc(t['description'][:240])}') ON CONFLICT (id) DO NOTHING;")
    ft = t["features"]
    lines.append(f"INSERT INTO public.track_audio_features (track_id, energy, danceability, valence, acousticness, instrumentalness, tempo, feature_source) VALUES ('{esc(t['id'])}',{ft['energy']},{ft['danceability']},{ft['valence']},{ft['acousticness']},{ft['instrumentalness']},{ft['tempo']},'{ft['feature_source']}') ON CONFLICT (track_id) DO NOTHING;")
with open("supabase/seed/001_seed_catalog.sql", "w", encoding="utf-8") as f:
    f.write("\n".join(lines) + "\n")
print(f"Wrote supabase/seed/001_seed_catalog.sql ({len(lines)} statements)")
