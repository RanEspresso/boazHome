#!/bin/bash
#
# AWS Redeploy Script for Trial Issue Log API
#
# This script updates ONLY the application code on an existing EC2 instance.
# Use this for Milestone 2+ deployments when infrastructure already exists.
#
# Prerequisites:
# - Initial deployment completed via deploy-aws.sh
# - trial-issues-keypair.pem exists
# - EC2 instance is running
#
# Usage:
#   ./redeploy-aws.sh                  # Redeploy code only
#   ./redeploy-aws.sh --with-migrations # Redeploy code and run all migrations
#   ./redeploy-aws.sh --migrate 002    # Redeploy and run specific migration
#

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
PROJECT_NAME="trial-issues"
AWS_REGION="${AWS_REGION:-us-east-1}"
KEY_PAIR_NAME="${PROJECT_NAME}-keypair"
MIGRATIONS_DIR="server/migrations"

# Migration options
RUN_MIGRATIONS=false
MIGRATION_TARGET=""

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_prerequisites() {
    log_info "Checking prerequisites..."

    # Check if key pair file exists
    if [ ! -f "${KEY_PAIR_NAME}.pem" ]; then
        log_error "Key pair file '${KEY_PAIR_NAME}.pem' not found."
        log_error "You must run deploy-aws.sh first for initial deployment."
        exit 1
    fi

    # Check if AWS CLI is installed
    if ! command -v aws &> /dev/null; then
        log_error "AWS CLI not found. Please install: https://aws.amazon.com/cli/"
        exit 1
    fi

    # Check AWS credentials
    if ! aws sts get-caller-identity &> /dev/null; then
        log_error "AWS credentials not configured. Run: aws configure"
        exit 1
    fi

    log_info "Prerequisites check passed ✓"
}

get_ec2_instance() {
    log_info "Finding EC2 instance..."

    EC2_PUBLIC_IP=$(aws ec2 describe-instances \
        --region "$AWS_REGION" \
        --filters "Name=tag:Name,Values=${PROJECT_NAME}-api" "Name=instance-state-name,Values=running" \
        --query 'Reservations[0].Instances[0].PublicIpAddress' \
        --output text)

    if [ "$EC2_PUBLIC_IP" == "None" ] || [ -z "$EC2_PUBLIC_IP" ]; then
        log_error "EC2 instance not found or not running."
        log_error "Please run deploy-aws.sh first for initial deployment."
        exit 1
    fi

    log_info "Found EC2 instance: $EC2_PUBLIC_IP ✓"
}

deploy_code() {
    log_info "Deploying updated code to EC2..."

    SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
    PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

    # Create temporary directory for transfer
    TEMP_DIR=$(mktemp -d)
    trap "rm -rf $TEMP_DIR" EXIT

    # Copy only source files (exclude node_modules, .env, logs)
    log_info "Preparing files for transfer..."
    rsync -av \
        --exclude 'node_modules' \
        --exclude '.env' \
        --exclude '.env.*' \
        --exclude '*.log' \
        --exclude '.DS_Store' \
        --exclude 'coverage' \
        --exclude '.nyc_output' \
        "${PROJECT_ROOT}/server/" \
        "${TEMP_DIR}/"

    # Copy to EC2 (exclude .env to preserve existing credentials)
    log_info "Transferring files to EC2 (this may take a few seconds)..."
    rsync -avz \
        --exclude '.env' \
        --exclude '.env.*' \
        --delete \
        -e "ssh -i ${KEY_PAIR_NAME}.pem -o StrictHostKeyChecking=no" \
        "${TEMP_DIR}/" \
        "ec2-user@${EC2_PUBLIC_IP}:~/espresso/server/"

    log_info "Files transferred ✓"
}

install_dependencies() {
    log_info "Installing Node.js dependencies on EC2..."

    ssh -i "${KEY_PAIR_NAME}.pem" -o StrictHostKeyChecking=no "ec2-user@${EC2_PUBLIC_IP}" << 'ENDSSH'
        cd ~/espresso/server
        npm install --production
ENDSSH

    log_info "Dependencies installed ✓"
}

restart_application() {
    log_info "Restarting application with PM2..."

    ssh -i "${KEY_PAIR_NAME}.pem" -o StrictHostKeyChecking=no "ec2-user@${EC2_PUBLIC_IP}" << 'ENDSSH'
        cd ~/espresso/server
        pm2 restart trial-issues-api
        pm2 save
ENDSSH

    log_info "Application restarted ✓"
}

validate_deployment() {
    log_info "Validating deployment..."

    # Wait for application to start
    sleep 5

    # Test health check
    HEALTH_CHECK_URL="http://${EC2_PUBLIC_IP}:3000/health"

    log_info "Testing health check endpoint: $HEALTH_CHECK_URL"

    RESPONSE=$(curl -s -w "\n%{http_code}" "$HEALTH_CHECK_URL" || echo "000")
    HTTP_CODE=$(echo "$RESPONSE" | tail -n 1)
    BODY=$(echo "$RESPONSE" | sed '$d')

    if [ "$HTTP_CODE" == "200" ]; then
        log_info "Health check passed ✓"
        echo "$BODY" | jq . 2>/dev/null || echo "$BODY"
    else
        log_error "Health check failed (HTTP $HTTP_CODE)"
        echo "$BODY"

        log_warn "Checking PM2 logs for errors..."
        ssh -i "${KEY_PAIR_NAME}.pem" -o StrictHostKeyChecking=no "ec2-user@${EC2_PUBLIC_IP}" \
            "pm2 logs trial-issues-api --lines 20 --nostream"

        exit 1
    fi
}

run_migrations() {
    log_info "Running database migrations..."

    SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
    PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

    # Get RDS endpoint and password from EC2 .env
    log_info "Fetching database credentials from EC2..."
    RDS_ENDPOINT=$(ssh -i "${KEY_PAIR_NAME}.pem" -o StrictHostKeyChecking=no "ec2-user@${EC2_PUBLIC_IP}" \
        "grep DB_HOST ~/espresso/server/.env | cut -d'=' -f2")
    RDS_PASSWORD=$(ssh -i "${KEY_PAIR_NAME}.pem" -o StrictHostKeyChecking=no "ec2-user@${EC2_PUBLIC_IP}" \
        "grep DB_PASSWORD ~/espresso/server/.env | cut -d'=' -f2")

    if [ -z "$RDS_ENDPOINT" ] || [ -z "$RDS_PASSWORD" ]; then
        log_error "Could not fetch database credentials from EC2"
        exit 1
    fi

    # Install PostgreSQL client on EC2 if needed
    log_info "Ensuring PostgreSQL client is installed..."
    ssh -i "${KEY_PAIR_NAME}.pem" -o StrictHostKeyChecking=no "ec2-user@${EC2_PUBLIC_IP}" \
        "command -v psql &> /dev/null || sudo dnf install -y postgresql15"

    if [ -n "$MIGRATION_TARGET" ]; then
        # Run specific migration
        migration_file=$(find "${PROJECT_ROOT}/${MIGRATIONS_DIR}" -name "${MIGRATION_TARGET}*.sql" -o -name "${MIGRATION_TARGET}_*.sql" 2>/dev/null | head -1)
        if [ -z "$migration_file" ] || [ ! -f "$migration_file" ]; then
            log_error "Migration file not found for: $MIGRATION_TARGET"
            exit 1
        fi
        run_single_migration "$migration_file"
    else
        # Run all migrations
        for migration in "${PROJECT_ROOT}/${MIGRATIONS_DIR}"/*.sql; do
            if [ -f "$migration" ]; then
                run_single_migration "$migration"
            fi
        done
    fi

    log_info "Migrations completed ✓"
}

run_single_migration() {
    local migration_file="$1"
    local filename=$(basename "$migration_file")

    log_info "Running migration: $filename"

    # Copy migration to EC2
    scp -i "${KEY_PAIR_NAME}.pem" \
        -o StrictHostKeyChecking=no \
        "$migration_file" \
        "ec2-user@${EC2_PUBLIC_IP}:/tmp/${filename}"

    # Execute migration
    ssh -i "${KEY_PAIR_NAME}.pem" -o StrictHostKeyChecking=no "ec2-user@${EC2_PUBLIC_IP}" \
        "PGPASSWORD='${RDS_PASSWORD}' psql -h '${RDS_ENDPOINT}' -U postgres -d trial_issues -f '/tmp/${filename}' && rm -f '/tmp/${filename}'"

    log_info "Migration $filename completed ✓"
}

print_summary() {
    echo ""
    echo "=========================================="
    echo "  🚀 Redeployment Complete!"
    echo "=========================================="
    echo ""
    echo "Application URL:"
    echo "  http://${EC2_PUBLIC_IP}:3000/health"
    echo ""
    if [ "$RUN_MIGRATIONS" = true ]; then
        echo "Migrations: Applied ✓"
        echo ""
    fi
    echo "SSH Access:"
    echo "  ssh -i ${KEY_PAIR_NAME}.pem ec2-user@${EC2_PUBLIC_IP}"
    echo ""
    echo "View Logs:"
    echo "  ssh -i ${KEY_PAIR_NAME}.pem ec2-user@${EC2_PUBLIC_IP} 'pm2 logs trial-issues-api'"
    echo ""
    echo "=========================================="
}

parse_args() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            --with-migrations)
                RUN_MIGRATIONS=true
                shift
                ;;
            --migrate)
                RUN_MIGRATIONS=true
                MIGRATION_TARGET="$2"
                shift 2
                ;;
            *)
                shift
                ;;
        esac
    done
}

main() {
    parse_args "$@"

    log_info "Starting code redeployment for Trial Issue Log API"
    log_info "Region: $AWS_REGION"

    check_prerequisites
    get_ec2_instance
    deploy_code
    install_dependencies

    if [ "$RUN_MIGRATIONS" = true ]; then
        run_migrations
    fi

    restart_application
    validate_deployment
    print_summary
}

# Run main function with arguments
main "$@"
