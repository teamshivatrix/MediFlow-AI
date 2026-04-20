# MediFlow AI – Smart Hospital Resource Balancer

A production-grade intelligent healthcare system that manages hospital resources, patient queues, and emergency services using real-time data and machine learning.

## Tech Stack

- **Frontend**: HTML5, TailwindCSS, Chart.js, Leaflet.js, Vanilla JS (ES6)
- **Backend**: Node.js, Express.js, JWT Auth
- **Database**: MongoDB with Mongoose
- **ML Service**: Python FastAPI with scikit-learn

## Project Structure

```
mediflow-ai/
├── frontend/          # Static HTML/CSS/JS frontend
├── backend/           # Node.js Express API
│   ├── models/        # Mongoose schemas
│   ├── routes/        # Express routes
│   ├── controllers/   # Route controllers
│   ├── services/      # Business logic
│   └── middleware/    # Auth & validation
├── ml-service/        # Python FastAPI ML microservice
└── database/          # Seed data & migration scripts
```

## Quick Start

### Prerequisites
- Node.js >= 18
- Python >= 3.9
- MongoDB (local or Atlas)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env   # fill in your values
npm run dev
```

### 2. ML Service Setup
```bash
cd ml-service
pip install -r requirements.txt
python main.py
```

### 3. Frontend
Open `frontend/index.html` in a browser, or serve with:
```bash
cd frontend
npx serve .
```

### 4. Seed Database
```bash
cd backend
npm run seed
```

## Environment Variables (backend/.env)

```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/mediflow
JWT_SECRET=your_jwt_secret_here
ML_SERVICE_URL=http://localhost:8000
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Admin/Hospital login |
| GET | /api/hospitals | List all hospitals |
| GET | /api/hospitals/:id | Hospital details |
| POST | /api/hospitals | Create hospital |
| PUT | /api/hospitals/:id/beds | Update bed availability |
| GET | /api/hospitals/nearest | Find nearest hospitals |
| GET | /api/patients | List patients |
| POST | /api/patients | Register patient |
| GET | /api/appointments | List appointments |
| POST | /api/appointments | Book appointment |
| GET | /api/ambulances | List ambulances |
| PUT | /api/ambulances/:id/location | Update ambulance location |
| GET | /api/medicines | Search medicines |
| POST | /api/ml/predict-load | Predict patient load |
| POST | /api/ml/symptom-check | AI symptom checker |
| POST | /api/ml/triage | Smart triage classification |

## ML Service Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /predict/load | Patient load forecasting |
| POST | /predict/symptoms | Symptom disease classification |
| POST | /predict/triage | Triage severity classification |
| GET | /health | Service health check |
