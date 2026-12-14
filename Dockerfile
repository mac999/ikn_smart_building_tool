# Node 22 (>= 22.5) so the BUILT-IN `node:sqlite` module is available.
# Alpine keeps the image small; node:sqlite is part of core (no native build).
FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

# Install only the production dependency (express).
COPY package*.json ./
RUN npm install --omit=dev

# App source.
COPY . .

# SQLite lives on a mounted volume at /data (see fly.toml). Create the dir so the
# image also runs standalone (`docker run`) with an ephemeral /data.
RUN mkdir -p /data
ENV DB_PATH=/data/assessments.db
ENV PORT=8080
EXPOSE 8080

CMD ["node", "--disable-warning=ExperimentalWarning", "server.js"]
