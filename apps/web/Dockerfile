FROM oven/bun:1.4.5-slim AS dependencies

WORKDIR /repo

COPY .npmrc ./

COPY package.json bun.lock ./
COPY apps/api/package.json apps/api
COPY apps/web/package.json apps/web
COPY packages/calcs/package.json packages/calcs
COPY packages/constants/package.json packages/constants
COPY packages/schemas/package.json packages/schemas

RUN bun install --frozen-lockfile --verbose

FROM dependencies AS build

COPY tsconfig.base.json ./
COPY apps/api apps/api
COPY apps/web apps/web
COPY packages packages

# Run the build script from the apps/web directory
RUN bun run --cwd apps/web build

FROM oven/bun:1.4.5-slim AS runner

WORKDIR /app

ENV NODE_ENV=production PORT=4000

COPY --from=build --chown=bun:bun /repo/apps/web/dist ./dist

USER bun

EXPOSE 4000

CMD [ "bun", "./dist/index.html" ]