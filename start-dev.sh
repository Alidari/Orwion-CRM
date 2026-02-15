#!/bin/bash

# Function to launch terminal (tries common emulators)
launch_terminal() {
    local TITLE="$1"
    local CMD="$2"
    local COLOR="$3"

    if command -v gnome-terminal &> /dev/null; then
        gnome-terminal --title="$TITLE" -- bash -c "$CMD; exec bash"
        return 0
    elif command -v x-terminal-emulator &> /dev/null; then
        x-terminal-emulator -T "$TITLE" -e "bash -c \"$CMD; exec bash\""
        return 0
    elif command -v konsole &> /dev/null; then
        konsole --workdir "$(pwd)" -e "bash -c \"$CMD; exec bash\""
        return 0
    elif command -v xterm &> /dev/null; then
        xterm -T "$TITLE" -e "bash -c \"$CMD; exec bash\""
        return 0
    else
        return 1
    fi
}

# Array to keep track of PIDs for the fallback mode
PIDS=()

# Cleanup function to kill background processes on exit
cleanup() {
    echo -e "\n\033[1;31mStopping all services...\033[0m"
    for pid in "${PIDS[@]}"; do
        kill "$pid" 2>/dev/null
    done
    exit
}

# Fallback function to run in current terminal
run_managed() {
    local TITLE="$1"
    local CMD="$2"
    local COLOR="$3"

    echo -e "\033[1;${COLOR}mStarting $TITLE in background...\033[0m"
    # Run command and prefix output with title
    (eval "$CMD" 2>&1 | sed "s/^/\033[1;${COLOR}m[$TITLE]\033[0m /") &
    PIDS+=($!)
}

echo "Starting Development Environment..."

# Try GUI terminals first
GUI_SUCCESS=true

# Check if we can even try GUI (DISPLAY check)
if [ -z "$DISPLAY" ]; then
    GUI_SUCCESS=false
fi

if [ "$GUI_SUCCESS" = true ]; then
    launch_terminal "Backend API" "cd backend && yarn start:dev" "34" || GUI_SUCCESS=false
    launch_terminal "Frontend (Vite)" "cd frontend && yarn start --host" "32" || GUI_SUCCESS=false
    launch_terminal "Frontend (Legacy)" "cd frontend && npm start -- --host" "33" || GUI_SUCCESS=false
fi

if [ "$GUI_SUCCESS" = false ]; then
    echo "No terminal emulator or display found. Running in managed mode (current terminal)..."
    trap cleanup SIGINT SIGTERM

    run_managed "BACKEND" "cd backend && yarn start:dev" "34"
    run_managed "FRONTEND_VITE" "cd frontend && yarn start --host" "32"
    run_managed "FRONTEND_LEGACY" "cd frontend && npm start -- --host" "33"
    
    echo -e "\033[1;35mAll services are running. Press CTRL+C to stop them all.\033[0m"
    wait
else
    echo "All services launched in separate windows."
fi


