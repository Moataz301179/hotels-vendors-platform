# HV Cost Control Plane — standalone engine image.
# NOTE: written but NOT built/tested in this environment (no Docker daemon on the build box).
FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 HVCCP_DATA_DIR=/data
WORKDIR /app
COPY requirements.lock /app/requirements.lock
RUN pip install --no-cache-dir -r requirements.lock
COPY hvccp /app/hvccp
COPY profiles /app/profiles
COPY bench /app/bench
COPY openapi.json /app/openapi.json
RUN useradd -r -u 10001 ccp && mkdir -p /data && chown ccp /data
USER ccp
VOLUME ["/data"]
EXPOSE 8080
# Required at runtime: HVCCP_API_KEYS_FILE (sha256(key) -> {tenant,tier,role,salt}), HVCCP_ANCHOR_KEY (Ed25519 PEM)
CMD ["python", "-m", "hvccp.cli", "serve", "--host", "0.0.0.0", "--port", "8080"]
