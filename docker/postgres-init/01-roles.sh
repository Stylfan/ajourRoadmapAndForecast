#!/bin/bash
# Creates the two runtime database roles at cluster initialization.
#
# - ajour_app:  the application role for all domain queries, fully subject to RLS
# - ajour_auth: the role Better Auth uses; only granted access to auth tables
#
# Passwords come from the environment (see docker-compose files). Migrations
# create the roles as NOLOGIN if they are missing, so this script only needs to
# guarantee LOGIN + password. It is idempotent.
#
# Two things are deliberate here. The passwords are required rather than
# defaulted: a fallback of "the role name as its own password" is worse
# than a failure, because it works. And they are passed to psql as
# variables and quoted with format(%L) inside the DO block rather than
# pasted into SQL by the shell, so a password containing a quote breaks
# nothing and injects nothing. scripts/ensure-roles.ts does the same and
# says why.
#
# psql does not interpolate :'var' inside a dollar-quoted DO body, so the
# passwords cross into the block through session settings: set_config()
# outside the block (where psql quotes them as literals), current_setting()
# inside it. \gset swallows the SELECT's output so no password reaches the
# container log.
set -euo pipefail

: "${AJOUR_APP_PASSWORD:?set AJOUR_APP_PASSWORD}"
: "${AJOUR_AUTH_PASSWORD:?set AJOUR_AUTH_PASSWORD}"

psql -v ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v app_pw="$AJOUR_APP_PASSWORD" -v auth_pw="$AJOUR_AUTH_PASSWORD" <<'EOSQL'
  SELECT set_config('ajour.app_pw', :'app_pw', false) AS app_pw_set,
         set_config('ajour.auth_pw', :'auth_pw', false) AS auth_pw_set \gset init_

  DO $$
  DECLARE
    v_app_pw text := current_setting('ajour.app_pw');
    v_auth_pw text := current_setting('ajour.auth_pw');
  BEGIN
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'ajour_app') THEN
      EXECUTE format('ALTER ROLE ajour_app LOGIN PASSWORD %L', v_app_pw);
    ELSE
      EXECUTE format('CREATE ROLE ajour_app LOGIN PASSWORD %L', v_app_pw);
    END IF;

    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'ajour_auth') THEN
      EXECUTE format('ALTER ROLE ajour_auth LOGIN PASSWORD %L', v_auth_pw);
    ELSE
      EXECUTE format('CREATE ROLE ajour_auth LOGIN PASSWORD %L', v_auth_pw);
    END IF;
  END
  $$;
EOSQL
