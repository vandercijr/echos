FROM node:22-alpine AS frontend-build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install
COPY . .
RUN npm run build

FROM node:22-alpine AS production
WORKDIR /app
COPY server/package.json server/package-lock.json* ./
RUN npm install
COPY server/ .
COPY --from=frontend-build /app/dist ../dist
EXPOSE 8080
ENV PORT=8080
CMD ["npm", "start"]
