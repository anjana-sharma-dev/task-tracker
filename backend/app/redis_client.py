import os
import redis
from rq import Queue

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
_ssl_kwargs = {"ssl_cert_reqs": None} if REDIS_URL.startswith("rediss://") else {}

r = redis.Redis.from_url(REDIS_URL, decode_responses=True, **_ssl_kwargs)

rq_redis = redis.Redis.from_url(REDIS_URL, **_ssl_kwargs)
queue = Queue("default", connection=rq_redis)
