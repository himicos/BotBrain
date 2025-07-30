# Telegram AI Support Bot Platform

## Overview

This is a multi-tenant Telegram AI support bot platform built with Node.js/Express backend and React frontend. The system enables businesses to deploy AI-powered customer support bots on Telegram with features like knowledge base integration, conversation management, human escalation, and prompt configuration.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Session Management**: Express sessions with PostgreSQL storage
- **Authentication**: Session-based authentication with bcrypt password hashing
- **API Design**: RESTful API with structured error handling

### Frontend Architecture
- **Framework**: React with TypeScript
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query for server state management
- **UI Components**: Radix UI primitives with Tailwind CSS styling
- **Build Tool**: Vite for development and bundling

### Database Design
- **Multi-tenancy**: Tenant-based data isolation with tenant-scoped queries
- **Core Entities**: Tenants, Users, Bots, Conversations, Messages, Knowledge Sources
- **Vector Support**: Prepared for pgvector integration for RAG functionality
- **Audit Trail**: Comprehensive logging for all system activities

## Key Components

### Telegram Bot Management
- **Bot Registration**: Secure storage of Telegram bot tokens with encryption
- **Webhook Handling**: Centralized webhook processing for multiple bots
- **Bot Modes**: Support for both showcase and dedicated bot deployments
- **Real-time Status**: Bot health monitoring and activity tracking

### Knowledge Base System
- **Multi-format Ingestion**: Support for Telegram exports, documents, and website crawling
- **Content Processing**: Document chunking and embedding preparation
- **Source Management**: Organized knowledge sources with metadata tracking
- **RAG Integration**: Prepared infrastructure for retrieval-augmented generation

### Conversation Management
- **Real-time Processing**: Live conversation tracking and status management
- **Multi-role Support**: User, assistant, and agent message handling
- **Escalation System**: Automated and manual handoff to human agents
- **Message History**: Complete conversation audit trail

### Human Escalation
- **Trigger System**: Configurable escalation rules based on keywords and confidence
- **Agent Interface**: Dashboard for human agents to handle escalated conversations
- **Bridging**: Seamless communication between agents and end users
- **Status Tracking**: Clear escalation status and resolution tracking

### Prompt Configuration
- **Template System**: Customizable system prompts and response templates
- **Parameter Control**: Fine-tuning of LLM parameters (temperature, top-p, max tokens)
- **Brand Customization**: Tenant-specific branding and tone configuration
- **A/B Testing**: Support for multiple prompt configurations

## Data Flow

### Incoming Messages
1. Telegram webhook receives message
2. Bot authentication and tenant identification
3. Conversation state retrieval or creation
4. RAG system queries knowledge base
5. LLM generates response with context
6. Confidence evaluation for escalation
7. Response delivery to user

### Knowledge Ingestion
1. File/URL upload through admin interface
2. Content extraction and preprocessing
3. Document chunking and metadata extraction
4. Embedding generation (prepared for vector storage)
5. Storage in tenant-scoped knowledge base
6. Indexing for retrieval system

### Human Escalation Flow
1. Automated trigger detection (low confidence, keywords)
2. Conversation status update to 'handoff'
3. Notification to support team
4. Agent response through admin interface
5. Message bridging back to end user
6. Resolution tracking and status updates

## External Dependencies

### Core Infrastructure
- **Database**: PostgreSQL 16+ with pgvector extension support
- **Session Store**: connect-pg-simple for PostgreSQL session storage
- **Password Security**: bcrypt for secure password hashing

### Telegram Integration
- **Bot API**: Grammy framework for Telegram bot operations
- **Webhook Security**: Token-based webhook authentication
- **Message Processing**: Real-time update handling

### AI/ML Services
- **LLM Integration**: Prepared for OpenAI GPT or compatible APIs
- **Embeddings**: Support for OpenAI embeddings or alternatives
- **Vector Search**: Infrastructure ready for pgvector similarity search

### Frontend Dependencies
- **UI Framework**: Radix UI for accessible component primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **Form Handling**: React Hook Form with Zod validation
- **Date Processing**: date-fns for time formatting and manipulation

## Deployment Strategy

### Development Environment
- **Database**: Docker Compose with PostgreSQL and pgvector
- **Build Process**: Vite for frontend, esbuild for backend bundling
- **Hot Reload**: Full-stack development server with HMR support
- **Environment Config**: .env-based configuration management

### Production Deployment
- **Build Pipeline**: Separate frontend and backend build processes
- **Static Assets**: Frontend builds to dist/public for static serving
- **Process Management**: Single Node.js process serving both API and static files
- **Database Migration**: Drizzle Kit for schema management and migrations

### Recent Implementation Updates (July 30, 2025)
- **Multi-language Support**: Complete Russian/English translations with context-aware language detection
- **Admin Functionality**: Role-based access control with super admin capabilities
- **Language Detection**: Telegram bot automatically detects Cyrillic text and responds in Russian
- **Default Super Admin**: Auto-created admin@telegram-ai-support.com / admin123456 for platform management
- **Enhanced Bot Logic**: Intelligent responses with escalation triggers for billing/payment keywords
- **Authentication Middleware**: Fixed for super admin tenant management and bot creation

### Scalability Considerations
- **Multi-tenant Architecture**: Horizontal scaling through tenant isolation
- **Stateless Design**: Session-based auth allows for load balancing
- **Database Optimization**: Indexed queries and connection pooling ready
- **CDN Integration**: Static asset optimization for global delivery

### Security Features
- **Data Encryption**: Sensitive data encrypted at rest (bot tokens, API keys)
- **Session Security**: Secure session configuration with appropriate timeouts
- **Input Validation**: Comprehensive request validation with Zod schemas
- **SQL Injection Prevention**: Parameterized queries through Drizzle ORM
- **CORS Protection**: Configured for secure cross-origin requests