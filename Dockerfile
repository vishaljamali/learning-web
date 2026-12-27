FROM node:20-alpine

WORKDIR /app

COPY package.json server.js ./
COPY index.html README.md ./
COPY student-rental/ ./student-rental/
COPY owner-desk/ ./owner-desk/

# SnapDeploy injects PORT (default 8080); npm start reads it via server.js
ENV PORT=8080
EXPOSE 8080

CMD ["npm", "start"]
