# Build the React app, then serve it and the API from one FastAPI process.
#   docker build -t mict-edms .
#   docker run -p 8000:8000 -e EDMS_SECRET_KEY=... -v edms-data:/data mict-edms

FROM node:22-alpine AS web
WORKDIR /web
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html vite.config.js tailwind.config.js ./
COPY public ./public
COPY src ./src
RUN npm run build

FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    EDMS_DATA_DIR=/data
WORKDIR /srv

COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

COPY backend ./backend
COPY --from=web /web/dist ./dist

RUN mkdir -p /data && useradd --system --uid 1001 edms && chown -R edms /data /srv
USER edms
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--app-dir", "backend", "--host", "0.0.0.0", "--port", "8000"]
