FROM node:25-alpine@sha256:bdf2cca6fe3dabd014ea60163eca3f0f7015fbd5c7ee1b0e9ccb4ced6eb02ef4
# Alpine fixes published since the base image was built
RUN apk upgrade --no-cache
ENV NODE_ENV=production
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
# The code stays root-owned and read-only; only profile pictures are written. In production a
# named volume is mounted on images/profiles: Docker fills an empty named volume from the image
# (files and owner), so a fresh one starts with defaultAvatar.png and is writable by node.
RUN chown node:node images/profiles
USER node
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/api/health || exit 1
CMD ["node", "src/index.js"]
