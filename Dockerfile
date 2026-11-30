FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
COPY --chown=node:node public ./public
RUN mkdir data && chown node:node data
USER node
EXPOSE 3001
CMD ["node", "server.js"]
