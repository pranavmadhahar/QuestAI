FROM node:24-bookworm-slim

RUN npm install -g @piotr-agier/google-drive-mcp@2.13.0

ENV MCP_TRANSPORT=http \
    MCP_HTTP_HOST=0.0.0.0 \
    MCP_HTTP_PORT=3100 \
    MCP_TEAM_MODE=true \
    MCP_TEAM_STORE=file \
    MCP_TEAM_STORE_PATH=/data/team-store.json \
    MCP_TRUST_PROXY=1

RUN mkdir -p /data && chown node:node /data

USER node

EXPOSE 3100

CMD ["google-drive-mcp", "start"]