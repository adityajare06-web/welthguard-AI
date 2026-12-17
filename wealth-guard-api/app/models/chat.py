"""Chat and AI interaction models."""

import enum
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from sqlalchemy import (
    String,
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Text,
    JSON,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Uuid as UUID
import uuid

from app.core.database import Base, BaseModelMixin


class ChatRole(str, enum.Enum):
    """Chat message roles."""
    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"
    TOOL = "tool"


class ChatSessionStatus(str, enum.Enum):
    """Chat session status."""
    ACTIVE = "active"
    ARCHIVED = "archived"
    DELETED = "deleted"


class ChatSession(Base, BaseModelMixin):
    """Chat conversation session."""

    __tablename__ = "chat_sessions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    status: Mapped[ChatSessionStatus] = mapped_column(
        Enum(ChatSessionStatus),
        default=ChatSessionStatus.ACTIVE,
        nullable=False,
    )

    # Context for AI
    context_json: Mapped[Optional[Dict[str, Any]]] = mapped_column(JSON, nullable=True)
    # Structure:
    # {
    #   "system_prompt": "...",
    #   "user_profile_summary": "...",
    #   "financial_context": {...},
    #   "active_tools": [...],
    #   "summary": "Previous conversation summary for context window management"
    # }

    # Settings
    model: Mapped[str] = mapped_column(String(50), default="gpt-4o", nullable=False)
    temperature: Mapped[float] = mapped_column(default=0.7, nullable=False)
    max_tokens: Mapped[int] = mapped_column(default=4096, nullable=False)

    # Stats
    message_count: Mapped[int] = mapped_column(default=0, nullable=False)
    total_tokens_used: Mapped[int] = mapped_column(default=0, nullable=False)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    last_message_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="chat_sessions")
    messages: Mapped[List["ChatMessage"]] = relationship(
        "ChatMessage",
        back_populates="session",
        cascade="all, delete-orphan",
        lazy="selectin",
        order_by="ChatMessage.created_at",
    )

    # Indexes
    __table_args__ = (
        Index("ix_chat_sessions_user_status", "user_id", "status"),
        Index("ix_chat_sessions_user_updated", "user_id", "updated_at"),
    )


class ChatMessage(Base, BaseModelMixin):
    """Individual chat message."""

    __tablename__ = "chat_messages"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("chat_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    role: Mapped[ChatRole] = mapped_column(
        Enum(ChatRole),
        nullable=False,
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)

    # Tool calls (for assistant messages)
    tool_calls: Mapped[Optional[List[Dict[str, Any]]]] = mapped_column(JSON, nullable=True)
    tool_call_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Metadata
    metadata_json: Mapped[Optional[Dict[str, Any]]] = mapped_column(JSON, nullable=True)
    # Structure:
    # {
    #   "tokens": {"prompt": 100, "completion": 50, "total": 150},
    #   "model": "gpt-4o",
    #   "finish_reason": "stop",
    #   "function_calls": [...],
    #   "citations": [...],
    #   "confidence": 0.95
    # }

    # Status
    is_edited: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    error: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    session: Mapped["ChatSession"] = relationship("ChatSession", back_populates="messages")

    # Indexes
    __table_args__ = (
        Index("ix_chat_messages_session_created", "session_id", "created_at"),
    )


class FinancialKnowledgeBase(Base, BaseModelMixin):
    """Financial knowledge base for RAG."""

    __tablename__ = "financial_knowledge_base"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False, index=True)  # tax, investment, insurance, etc.
    subcategory: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)
    tags: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)

    # Source
    source: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)  # url, document name
    source_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    authority: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)  # RBI, SEBI, Income Tax Dept, etc.

    # Embedding
    embedding: Mapped[Optional[List[float]]] = mapped_column(JSON, nullable=True)
    embedding_model: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    chunk_index: Mapped[int] = mapped_column(default=0, nullable=False)
    parent_doc_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("financial_knowledge_base.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Status
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    verified_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    chunks: Mapped[List["FinancialKnowledgeBase"]] = relationship(
        "FinancialKnowledgeBase",
        back_populates="parent_doc",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    parent_doc: Mapped[Optional["FinancialKnowledgeBase"]] = relationship(
        "FinancialKnowledgeBase",
        back_populates="chunks",
        remote_side=[id],
    )

    # Indexes
    __table_args__ = (
        Index("ix_knowledge_category_active", "category", "is_active"),
        Index("ix_knowledge_tags", "tags"),
    )