#!/bin/bash

# MatriAI - Start Script
# Starts both backend (TypeScript) and frontend services

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}                    MatriAI Startup                      ${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

# Get the script's directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BE_DIR="$SCRIPT_DIR/be"
FE_DIR="$SCRIPT_DIR/fe"

# Function to cleanup background processes on exit
cleanup() {
    echo -e "\n${YELLOW}Shutting down services...${NC}"
    kill $BE_PID 2>/dev/null || true
    kill $FE_PID 2>/dev/null || true
    echo -e "${GREEN}✓ All services stopped${NC}"
    exit 0
}

trap cleanup SIGINT SIGTERM

# Check if required directories exist
if [ ! -d "$BE_DIR" ]; then
    echo -e "${RED}✗ Backend directory not found: $BE_DIR${NC}"
    exit 1
fi

if [ ! -d "$FE_DIR" ]; then
    echo -e "${RED}✗ Frontend directory not found: $FE_DIR${NC}"
    exit 1
fi

# Start Backend (TypeScript)
echo -e "\n${YELLOW}Starting Backend (TypeScript/Express)...${NC}"
cd "$BE_DIR"

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}Installing backend dependencies...${NC}"
    pnpm install
fi

# Generate Prisma client if needed
if [ ! -d "node_modules/.prisma" ]; then
    echo -e "${YELLOW}Generating Prisma client...${NC}"
    pnpm db:generate
fi

pnpm dev &
BE_PID=$!
echo -e "${GREEN}✓ Backend started (PID: $BE_PID) - http://localhost:8000${NC}"

# Give backend a moment to start
sleep 2

# Start Frontend
echo -e "\n${YELLOW}Starting Frontend (Next.js)...${NC}"
cd "$FE_DIR"

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}Installing frontend dependencies...${NC}"
    pnpm install
fi

pnpm dev &
FE_PID=$!
echo -e "${GREEN}✓ Frontend started (PID: $FE_PID) - http://localhost:3000${NC}"

echo -e "\n${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}All services running!${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "  Backend API:  ${BLUE}http://localhost:8000${NC}"
echo -e "  Frontend:     ${BLUE}http://localhost:3000${NC}"
echo -e "  Health Check: ${BLUE}http://localhost:8000/health${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${YELLOW}Press Ctrl+C to stop all services${NC}\n"

# Wait for both processes
wait $BE_PID $FE_PID
