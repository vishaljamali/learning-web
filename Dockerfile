FROM node:20-alpine

WORKDIR /app

# Copy ALL HTML pages and project folders (ignored files are listed in .dockerignore)
COPY . .

# SnapDeploy injects PORT (default 8080); npm start reads it via server.js
ENV PORT=8080
EXPOSE 8080

CMD ["npm", "start"]
