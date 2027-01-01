\set ON_ERROR_STOP on
\getenv app_password APP_PASSWORD
CREATE ROLE astral_app LOGIN PASSWORD :'app_password';
\i /schema.sql
GRANT USAGE ON SCHEMA public TO astral_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO astral_app;
