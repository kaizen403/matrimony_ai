#!/bin/bash

# MatriAI - Docker Start Script
# Starts all services using Docker Compose

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}              MatriAI Docker Startup                     ${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

# Check for .env file in backend
if [ ! -f "be/.env" ]; then
    echo -e "${YELLOW}⚠ No .env file found in be/ directory${NC}"
    echo -e "${YELLOW}  Copy be/.env.example to be/.env and add your credentials${NC}"
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}✗ Docker is not running. Please start Docker first.${NC}"
    exit 1
fi

case "$1" in
    "stop")
        echo -e "${YELLOW}Stopping all services...${NC}"
        docker-compose down
        echo -e "${GREEN}✓ All services stopped${NC}"
        ;;
    "build")
        echo -e "${YELLOW}Building and starting services...${NC}"
        docker-compose up --build -d
        echo -e "${GREEN}✓ Services built and started${NC}"
        ;;
    "logs")
        docker-compose logs -f
        ;;
    "status")
        docker-compose ps
        ;;
    *)
        echo -e "${YELLOW}Starting services...${NC}"
        docker-compose up -d
        echo -e "\n${GREEN}✓ All services started!${NC}"
        echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        echo -e "  Backend API:  ${BLUE}http://localhost:8000${NC}"
        echo -e "  Frontend:     ${BLUE}http://localhost:3000${NC}"
        echo -e "  Health Check: ${BLUE}http://localhost:8000/health${NC}"
        echo -e "  PostgreSQL:   ${BLUE}localhost:5432${NC}"
        echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        echo -e "\nCommands:"
        echo -e "  ${YELLOW}./start-docker.sh stop${NC}   - Stop all services"
        echo -e "  ${YELLOW}./start-docker.sh logs${NC}   - View logs"
        echo -e "  ${YELLOW}./start-docker.sh status${NC} - Check status"
        echo -e "  ${YELLOW}./start-docker.sh build${NC}  - Rebuild and start"
        ;;
esac
