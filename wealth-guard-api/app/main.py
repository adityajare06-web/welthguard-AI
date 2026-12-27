"""Main FastAPI application entry point."""

from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, HTTPException
from pydantic import ValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
import structlog

try:
    import brotli
except ImportError:
    brotli = None

from app.core.config import settings
from app.core.cache import close_cache
from app.core.database import init_db, close_db
from app.core.exceptions import (
    WealthGuardException,
    wealthguard_exception_handler,
    http_exception_handler,
    validation_exception_handler,
    generic_exception_handler,
)
from app.core.security import SECURITY_HEADERS
from app.api.v1 import api_router


# Configure structured logging
structlog.configure(
    processors=[
        structlog.stdlib.filter_by_level,
        structlog.stdlib.add_logger_name,
        structlog.stdlib.add_log_level,
        structlog.stdlib.PositionalArgumentsFormatter(),
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        structlog.processors.UnicodeDecoder(),
        structlog.processors.JSONRenderer(),
    ],
    context_class=dict,
    logger_factory=structlog.stdlib.LoggerFactory(),
    cache_logger_on_first_use=True,
)

logger = structlog.get_logger()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager."""
    import asyncio
    logger.info("starting_application", version=settings.APP_VERSION, environment=settings.ENVIRONMENT)
    try:
        await asyncio.wait_for(init_db(), timeout=45.0)
        logger.info("database_initialized")
    except Exception as e:
        logger.warning("database_init_skipped", detail=str(e))

    yield

    logger.info("shutting_down_application")
    await close_cache()
    await close_db()
    logger.info("database_closed")


def create_application() -> FastAPI:
    """Create and configure FastAPI application."""
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description="Wealth Guard AI - Personal Finance Tracking & Portfolio Management API",
        docs_url="/docs" if settings.DEBUG else None,
        redoc_url="/redoc" if settings.DEBUG else None,
        openapi_url="/openapi.json" if settings.DEBUG else None,
        lifespan=lifespan,
    )

    # CORS Middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=settings.CORS_ALLOW_CREDENTIALS,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Total-Count", "X-Page-Count"],
    )

    # GZip Compression (fallback when client does not accept Brotli)
    app.add_middleware(GZipMiddleware, minimum_size=1000)

    # Brotli Compression Middleware
    if brotli is not None:
        class BrotliMiddleware(BaseHTTPMiddleware):
            async def dispatch(self, request: Request, call_next):
                response = await call_next(request)
                accept_enc = request.headers.get("accept-encoding", "")
                if (
                    request.method == "HEAD"
                    or "br" not in accept_enc
                    or "content-encoding" in response.headers
                    or response.status_code < 200
                    or response.status_code in (204, 304)
                ):
                    return response

                content_type = response.headers.get("content-type", "")
                if "text/event-stream" in content_type:
                    return response

                body = b""
                async for chunk in response.body_iterator:
                    body += chunk

                if len(body) < 500:
                    return Response(
                        content=body,
                        status_code=response.status_code,
                        headers=dict(response.headers),
                        media_type=response.media_type,
                    )

                compressed = brotli.compress(body, quality=4)
                headers = dict(response.headers)
                headers["content-encoding"] = "br"
                headers["content-length"] = str(len(compressed))
                headers["vary"] = "Accept-Encoding"
                return Response(
                    content=compressed,
                    status_code=response.status_code,
                    headers=headers,
                    media_type=response.media_type,
                )

        app.add_middleware(BrotliMiddleware)

    # Security Headers Middleware
    @app.middleware("http")
    async def add_security_headers(request: Request, call_next):
        response = await call_next(request)
        for header, value in SECURITY_HEADERS.items():
            response.headers[header] = value
        return response

    # Request ID Middleware
    @app.middleware("http")
    async def add_request_id(request: Request, call_next):
        import uuid
        request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response

    # Exception Handlers
    app.add_exception_handler(WealthGuardException, wealthguard_exception_handler)
    app.add_exception_handler(HTTPException, http_exception_handler)
    app.add_exception_handler(ValidationError, validation_exception_handler)
    app.add_exception_handler(Exception, generic_exception_handler)

    # Include API Router
    app.include_router(api_router, prefix=settings.API_V1_PREFIX)

    # Health Check Endpoint (supports GET and HEAD for UptimeRobot & Render probes)
    @app.api_route("/health", methods=["GET", "HEAD"], tags=["Health"])
    async def health_check():
        return {
            "status": "healthy",
            "version": settings.APP_VERSION,
            "environment": settings.ENVIRONMENT,
        }

    @app.api_route("/", methods=["GET", "HEAD"], tags=["Root"])
    async def root():
        return {
            "name": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "description": "Wealth Guard AI API",
            "docs": "/docs" if settings.DEBUG else "Documentation disabled in production",
        }

    return app


# Create app instance
app = create_application()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
        workers=settings.WORKERS if not settings.DEBUG else 1,
    )