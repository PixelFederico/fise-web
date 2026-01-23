FROM node:lts AS runtime
WORKDIR /app

COPY . .

RUN npm install

ENV HOST=0.0.0.0
ENV PORT=4321
ENV SITE_URL=http://localhost:4321
ENV BACKEND_URL=http://localhost
ENV DB_USER=postgres
ENV DB_PASSWORD="postgres"
ENV DB_HOST=fise-db
ENV DB_PORT=5432
ENV DB_NAME=postgres

RUN npx prisma generate

RUN npm run build

EXPOSE 4321

CMD npx prisma migrate deploy && npm run generateKey && node ./dist/server/entry.mjs
