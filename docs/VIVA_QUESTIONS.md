# SonicWave — Technical Viva Questions & Answers

1. **Why hybrid recommendations?** Combines audio features + TF-IDF content similarity with SVD collaborative filtering and MMR diversity to solve cold-start and raise catalog coverage to 97.3%.
2. **How is music streamed legally?** 148 verified tracks from Audius Public API v1 (HTTP 206 range-verified). No scraping, no DRM bypass, no unauthorized caching.
3. **How does uninterrupted playback work?** One persistent `<audio>` element inside `AppShell` driven by a persisted Zustand store.
4. **How is the visualizer truly audio-reactive?** Live Web Audio API `AnalyserNode` FFT/waveform data rendered via `requestAnimationFrame`, pausing when paused or hidden.
5. **How is database security enforced?** RLS on all 35 PostgreSQL tables with owner isolation and `is_admin()` helper.
