# Lab: Node + Chromium (Playwright) phục vụ 40 trang có lỗ hổng và trình duyệt nạn nhân.
# Build từ context ./lab (xem docker-compose.yml).
FROM mcr.microsoft.com/playwright:v1.66.1-noble
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund
COPY src ./src
USER pwuser
EXPOSE 4000
CMD ["node", "src/server.mjs"]
