-- Initialize separate databases for each microservice
CREATE DATABASE gym_identity;
CREATE DATABASE gym_tenant;
CREATE DATABASE gym_membership;

-- Non-superuser application role required so PostgreSQL enforces Row-Level Security (RLS)
CREATE ROLE gym_app_user WITH LOGIN PASSWORD 'gym_secure_pass';

GRANT ALL PRIVILEGES ON DATABASE gym_identity TO gym_app_user;
GRANT ALL PRIVILEGES ON DATABASE gym_tenant TO gym_app_user;
GRANT ALL PRIVILEGES ON DATABASE gym_membership TO gym_app_user;
