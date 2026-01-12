#!/bin/bash
#
# Database Migration Script for Trial Issue Log API
#
# This script runs PostgreSQL migrations on AWS RDS via EC2 instance.
# RDS is not publicly accessible, so we SSH through EC2 to run migrations.
#
# Prerequisites:
# - Initial deployment completed via deploy-aws.sh
# - trial-issues-keypair.pem exists
# - EC2 instance is running
# - deployment-info.txt exists with RDS credentials
#
# Usage:
#   ./run-migrations.sh                    # Run all pending migrations
#   ./run-migrations.sh 002               # Run specific migration (002_*.sql)
#   ./run-migrations.sh --list            # List available migrations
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

    # Get script directory
    SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
    PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

    # Check if key pair file exists
    if [ ! -f "${SCRIPT_DIR}/../${KEY_PAIR_NAME}.pem" ]; then
        if [ ! -f "${KEY_PAIR_NAME}.pem" ]; then
            log_error "Key pair file '${KEY_PAIR_NAME}.pem' not found."
            log_error "You must run deploy-aws.sh first for initial deployment."
            exit 1
        fi
        KEY_PAIR_PATH="${KEY_PAIR_NAME}.pem"
    else
        KEY_PAIR_PATH="${SCRIPT_DIR}/../${KEY_PAIR_NAME}.pem"
    fi

    # Check if migrations directory exists
    if [ ! -d "${PROJECT_ROOT}/${MIGRATIONS_DIR}" ]; then
        log_error "Migrations directory not found: ${PROJECT_ROOT}/${MIGRATIONS_DIR}"
        exit 1
    fi

    # Check if AWS CLI is installed
    if ! command -v aws &> /dev/null; then
        log_error "AWS CLI not found. Please install: https://aws.amazon.com/cli/"
        exit 1
    fi

    log_info "Prerequisites check passed ✓"
}

get_deployment_info() {
    log_info "Getting deployment information..."

    SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

    # Try to find deployment-info.txt
    if [ -f "${SCRIPT_DIR}/../deployment-info.txt" ]; then
        DEPLOY_INFO="${SCRIPT_DIR}/../deployment-info.txt"
    elif [ -f "deployment-info.txt" ]; then
        DEPLOY_INFO="deployment-info.txt"
    else
        log_warn "deployment-info.txt not found, fetching from AWS..."
        fetch_from_aws
        return
    fi

    # Parse deployment info
    RDS_ENDPOINT=$(grep "Endpoint:" "$DEPLOY_INFO" | head -1 | awk '{print $2}')
    RDS_PASSWORD=$(grep "Password:" "$DEPLOY_INFO" | head -1 | awk '{print $2}')
    EC2_PUBLIC_IP=$(grep "Public IP:" "$DEPLOY_INFO" | head -1 | awk '{print $3}')

    if [ -z "$RDS_ENDPOINT" ] || [ -z "$EC2_PUBLIC_IP" ]; then
        log_warn "Could not parse deployment-info.txt, fetching from AWS..."
        fetch_from_aws
    else
        log_info "RDS Endpoint: $RDS_ENDPOINT"
        log_info "EC2 Instance: $EC2_PUBLIC_IP"
    fi
}

fetch_from_aws() {
    # Get EC2 instance IP
    EC2_PUBLIC_IP=$(aws ec2 describe-instances \
        --region "$AWS_REGION" \
        --filters "Name=tag:Name,Values=${PROJECT_NAME}-api" "Name=instance-state-name,Values=running" \
        --query 'Reservations[0].Instances[0].PublicIpAddress' \
        --output text)

    if [ "$EC2_PUBLIC_IP" == "None" ] || [ -z "$EC2_PUBLIC_IP" ]; then
        log_error "EC2 instance not found or not running."
        exit 1
    fi

    # Get RDS endpoint
    RDS_ENDPOINT=$(aws rds describe-db-instances \
        --db-instance-identifier "${PROJECT_NAME}-db" \
        --region "$AWS_REGION" \
        --query 'DBInstances[0].Endpoint.Address' \
        --output text)

    if [ "$RDS_ENDPOINT" == "None" ] || [ -z "$RDS_ENDPOINT" ]; then
        log_error "RDS instance not found."
        exit 1
    fi

    log_info "RDS Endpoint: $RDS_ENDPOINT"
    log_info "EC2 Instance: $EC2_PUBLIC_IP"

    # Get password from EC2 .env file
    log_info "Fetching database password from EC2..."
    RDS_PASSWORD=$(ssh -i "$KEY_PAIR_PATH" \
        -o StrictHostKeyChecking=no \
        -o UserKnownHostsFile=/dev/null \
        "ec2-user@${EC2_PUBLIC_IP}" \
        "grep DB_PASSWORD ~/espresso/server/.env | cut -d'=' -f2" 2>/dev/null)
}

list_migrations() {
    log_info "Available migrations:"
    echo ""

    SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
    PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

    for migration in "${PROJECT_ROOT}/${MIGRATIONS_DIR}"/*.sql; do
        if [ -f "$migration" ]; then
            filename=$(basename "$migration")
            echo "  - $filename"
        fi
    done
    echo ""
}

run_migration() {
    local migration_file="$1"
    local filename=$(basename "$migration_file")

    log_info "Running migration: $filename"

    # Copy migration file to EC2
    scp -i "$KEY_PAIR_PATH" \
        -o StrictHostKeyChecking=no \
        -o UserKnownHostsFile=/dev/null \
        "$migration_file" \
        "ec2-user@${EC2_PUBLIC_IP}:/tmp/${filename}"

    # Install PostgreSQL client on EC2 if not present and run migration
    ssh -i "$KEY_PAIR_PATH" \
        -o StrictHostKeyChecking=no \
        -o UserKnownHostsFile=/dev/null \
        "ec2-user@${EC2_PUBLIC_IP}" << ENDSSH
        # Install PostgreSQL client if not present
        if ! command -v psql &> /dev/null; then
            echo "Installing PostgreSQL client..."
            sudo dnf install -y postgresql15
        fi

        # Run migration
        echo "Executing migration: ${filename}"
        PGPASSWORD="${RDS_PASSWORD}" psql \
            -h "${RDS_ENDPOINT}" \
            -U postgres \
            -d trial_issues \
            -f "/tmp/${filename}"

        # Cleanup
        rm -f "/tmp/${filename}"
ENDSSH

    if [ $? -eq 0 ]; then
        log_info "Migration $filename completed successfully ✓"
    else
        log_error "Migration $filename failed"
        exit 1
    fi
}

run_all_migrations() {
    log_info "Running all migrations..."

    SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
    PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

    for migration in "${PROJECT_ROOT}/${MIGRATIONS_DIR}"/*.sql; do
        if [ -f "$migration" ]; then
            run_migration "$migration"
        fi
    done

    log_info "All migrations completed ✓"
}

run_specific_migration() {
    local migration_num="$1"

    SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
    PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

    # Find migration file matching the number
    migration_file=$(find "${PROJECT_ROOT}/${MIGRATIONS_DIR}" -name "${migration_num}*.sql" -o -name "${migration_num}_*.sql" 2>/dev/null | head -1)

    if [ -z "$migration_file" ] || [ ! -f "$migration_file" ]; then
        log_error "Migration file not found for: $migration_num"
        log_info "Available migrations:"
        list_migrations
        exit 1
    fi

    run_migration "$migration_file"
}

print_summary() {
    echo ""
    echo "=========================================="
    echo "  ✅ Migration Complete!"
    echo "=========================================="
    echo ""
    echo "Verify with:"
    echo "  curl http://${EC2_PUBLIC_IP}:3000/health"
    echo ""
    echo "Check database schema:"
    echo "  ssh -i ${KEY_PAIR_NAME}.pem ec2-user@${EC2_PUBLIC_IP}"
    echo "  PGPASSWORD=\$DB_PASSWORD psql -h <rds-endpoint> -U postgres -d trial_issues -c '\\d issues'"
    echo ""
    echo "=========================================="
}

main() {
    local action="${1:-all}"

    log_info "Starting database migration for Trial Issue Log API"
    log_info "Region: $AWS_REGION"

    check_prerequisites
    get_deployment_info

    case "$action" in
        --list|-l)
            list_migrations
            ;;
        all)
            run_all_migrations
            print_summary
            ;;
        *)
            run_specific_migration "$action"
            print_summary
            ;;
    esac
}

# Run main function with arguments
main "$@"
