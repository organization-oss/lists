# Data

The source of truth is `data/lists/YYYY-MM-DD.json` in this repository. The
build reads the newest file, copies it to `dist/data/lists.json`, and renders
`dist/index.html`.

There is no runtime CORS call and no external data checkout. Schema work that is
not specific to this application belongs to `gardusi-gustavo/json`.
