# SEVI project page

This folder is a ready-to-publish static project page for:

**SEVI: Safe Evidential Real-World Reinforcement Learning**  
Shaekh Mohammad Shithil, Lantao Liu  
Indiana University Bloomington  
IEEE Robotics and Automation Letters (RA-L), 2026

## Publish on GitHub Pages

1. Create a new GitHub repository, for example `sevi`.
2. Upload the entire contents of this folder to the repository root.
3. On GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select `main` and `/ (root)`, then save.
6. GitHub will show the public project-page URL after deployment.

No build step is required.

## How the page is organized

| File | What it holds |
|---|---|
| `index.html` | All text and section order |
| `static/css/style.css` | Styling |
| `static/js/main.js` | Video player, tabs, coverage slider |
| `static/js/method.js` | Method figure: which case is shown |
| `static/js/charts.js` | Draws every chart (results, learning curves, data coverage, analysis tabs) |
| `static/js/figure-data.js` | Numbers behind every chart |
| `static/js/sim-data.js` | Simulation Tasks: the logged values shown above the clips |
| `static/videos/sim/`, `static/images/sim/` | Simulation Tasks clips and their first frames. Made together with `sim-data.js`, so replace them together |
| `preview.py` | Local preview server (not used by GitHub Pages) |
| `static/videos/sevi_intro.mp4` | Narrated intro video at the top of the page |
| `static/videos/` | Full-length source videos |
| `static/videos/clips/` | Short clips cut from those videos, used in the page sections |
| `static/images/iub-logo.png` | Official IU Bloomington logo (`IUB.H_WEB`) |
| `static/images/posters/` | Still shown before each clip loads (same file name as the clip) |
| `static/videos/method/`, `static/images/method/` | Method figure clips and their first frames. The drawn paths in `index.html` follow the gripper in these clips, so replace both together |
| `static/images/figures/` | Framework figure rendered from the paper PDF (not shown on the page) |

**Replacing a clip:** overwrite the file in `static/videos/clips/` and the poster with the same name.
Use H.264 MP4 with fast start, about 1280 px wide.

**Changing results:** edit `results` in `static/js/figure-data.js`. The learning, coverage and analysis charts use the same file.

## Things to update later

- The `Code` button opens https://github.com/shaekhShithil/SEVI.
- The `YouTube` button opens https://youtu.be/WnJC8HK8yBM. The intro video on the page is a separate file in `static/videos/`.
- The `Paper` button opens arXiv (2610.31829). `static/pdfs/` keeps a copy that the page no longer links to.

## Local preview

```bash
python3 preview.py
```

then visit `http://localhost:8000`. The plain `python3 -m http.server` cannot seek inside videos.

## Credits

Page design adapted from [Proxy Policy Steering](https://ppsteering.github.io/).
