-- Initialize monolith database
CREATE DATABASE gym_db;

-- Non-superuser application role required so PostgreSQL enforces Row-Level Security (RLS)
CREATE ROLE gym_app_user WITH LOGIN PASSWORD 'gym_secure_pass';

GRANT ALL PRIVILEGES ON DATABASE gym_db TO gym_app_user;
