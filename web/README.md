# Smart Waste Monitor — React frontend

## Prerequisites
- Backend running on `http://127.0.0.1:8000` from the project root.
  ```bash
  cd Gestion-Intelligent-D-chets-main
  python app.py
  ```

## Run frontend
```bash
cd web
npm install
npm run dev -- --port 5173
```

Open: http://localhost:5173

## Notes
- API calls are proxied to the backend via Vite dev server config.
- Seed demo readings from the Overview page to populate the map, KPIs, and route card.
