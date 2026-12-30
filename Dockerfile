FROM node:24-alpine
WORKDIR /game
COPY public ./public
COPY server.mjs package.json ./
RUN mkdir data && chown node:node data
USER node
ENV HOST=0.0.0.0 PORT=4180
VOLUME ["/game/data"]
EXPOSE 4180
CMD ["node","server.mjs"]
