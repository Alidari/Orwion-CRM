#!/bin/bash

# Function to launch terminal (tries common emulators)
launch_terminal() {
    local TITLE="$1"
    local CMD="$2"

    if command -v gnome-terminal &> /dev/null; then
        gnome-terminal --title="$TITLE" -- bash -c "$CMD; exec bash"
    elif command -v x-terminal-emulator &> /dev/null; then
        x-terminal-emulator -T "$TITLE" -e "bash -c \"$CMD; exec bash\""
    elif command -v konsole &> /dev/null; then
        konsole --workdir "$(pwd)" -e "bash -c \"$CMD; exec bash\""
    elif command -v xterm &> /dev/null; then
        xterm -T "$TITLE" -e "bash -c \"$CMD; exec bash\""
    else
        echo "No terminal emulator found. Please run this command manually:"
        echo "  $CMD"
    fi
}

echo "Starting Backend (NestJS)..."
launch_terminal "Backend API" "cd backend && yarn start:dev"

echo "Starting Frontend (Vite)..."
launch_terminal "Frontend (Vite)" "cd frontend && yarn start"

echo "Starting Frontend (Legacy/npm)..."
launch_terminal "Frontend (Legacy)" "cd frontend && npm start"

echo "All services launched (or commands printed)."
