#!/bin/bash
#
# AWS Teardown Script for Trial Issue Log API
#
# This script destroys all AWS resources created by deploy-aws.sh:
# - EC2 instance
# - RDS instance
# - Security groups
# - Key pair
#
# Prerequisites:
# - AWS CLI installed and configured
# - deployment-info.txt file from deployment
#
# Usage: ./teardown-aws.sh
#

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Configuration
PROJECT_NAME="trial-issues"
AWS_REGION="${AWS_REGION:-us-east-1}"
RDS_INSTANCE_ID="${PROJECT_NAME}-db"
KEY_PAIR_NAME="${PROJECT_NAME}-keypair"

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

confirm_teardown() {
    echo ""
    echo "=========================================="
    echo "  ⚠️  WARNING: DESTRUCTIVE OPERATION"
    echo "=========================================="
    echo ""
    echo "This will permanently delete:"
    echo "  - EC2 instance (${PROJECT_NAME}-api)"
    echo "  - RDS database (${RDS_INSTANCE_ID})"
    echo "  - Security groups"
    echo "  - Key pair"
    echo ""
    echo "All data will be LOST!"
    echo ""
    read -p "Are you sure you want to continue? (type 'yes' to confirm): " CONFIRM

    if [ "$CONFIRM" != "yes" ]; then
        log_info "Teardown cancelled."
        exit 0
    fi
}

terminate_ec2_instance() {
    log_info "Terminating EC2 instance..."

    # Find instance by name tag
    INSTANCE_ID=$(aws ec2 describe-instances \
        --region "$AWS_REGION" \
        --filters "Name=tag:Name,Values=${PROJECT_NAME}-api" "Name=instance-state-name,Values=running,stopped,pending" \
        --query 'Reservations[0].Instances[0].InstanceId' \
        --output text 2>/dev/null)

    if [ "$INSTANCE_ID" == "None" ] || [ -z "$INSTANCE_ID" ]; then
        log_warn "No EC2 instance found. Skipping."
        return 0
    fi

    log_info "Found instance: $INSTANCE_ID"

    aws ec2 terminate-instances \
        --instance-ids "$INSTANCE_ID" \
        --region "$AWS_REGION" \
        > /dev/null

    log_info "Waiting for instance to terminate..."

    aws ec2 wait instance-terminated \
        --instance-ids "$INSTANCE_ID" \
        --region "$AWS_REGION"

    log_info "EC2 instance terminated ✓"
}

delete_rds_instance() {
    log_info "Deleting RDS instance..."

    # Check if RDS instance exists
    if ! aws rds describe-db-instances \
        --db-instance-identifier "$RDS_INSTANCE_ID" \
        --region "$AWS_REGION" &> /dev/null; then
        log_warn "RDS instance not found. Skipping."
        return 0
    fi

    log_info "Found RDS instance: $RDS_INSTANCE_ID"

    # Delete without final snapshot (pilot project, no need for backup)
    aws rds delete-db-instance \
        --db-instance-identifier "$RDS_INSTANCE_ID" \
        --skip-final-snapshot \
        --region "$AWS_REGION" \
        > /dev/null

    log_info "Waiting for RDS deletion (this may take 5-10 minutes)..."

    aws rds wait db-instance-deleted \
        --db-instance-identifier "$RDS_INSTANCE_ID" \
        --region "$AWS_REGION"

    log_info "RDS instance deleted ✓"
}

delete_security_groups() {
    log_info "Deleting security groups..."

    # Wait a bit for resources to fully terminate
    sleep 10

    # Delete EC2 security group
    EC2_SG_ID=$(aws ec2 describe-security-groups \
        --region "$AWS_REGION" \
        --filters "Name=group-name,Values=${PROJECT_NAME}-ec2-sg" \
        --query 'SecurityGroups[0].GroupId' \
        --output text 2>/dev/null)

    if [ "$EC2_SG_ID" != "None" ] && [ -n "$EC2_SG_ID" ]; then
        log_info "Deleting EC2 security group: $EC2_SG_ID"
        aws ec2 delete-security-group \
            --group-id "$EC2_SG_ID" \
            --region "$AWS_REGION" 2>/dev/null || log_warn "Failed to delete EC2 security group (may have dependencies)"
    fi

    # Delete RDS security group
    RDS_SG_ID=$(aws ec2 describe-security-groups \
        --region "$AWS_REGION" \
        --filters "Name=group-name,Values=${PROJECT_NAME}-rds-sg" \
        --query 'SecurityGroups[0].GroupId' \
        --output text 2>/dev/null)

    if [ "$RDS_SG_ID" != "None" ] && [ -n "$RDS_SG_ID" ]; then
        log_info "Deleting RDS security group: $RDS_SG_ID"
        aws ec2 delete-security-group \
            --group-id "$RDS_SG_ID" \
            --region "$AWS_REGION" 2>/dev/null || log_warn "Failed to delete RDS security group (may have dependencies)"
    fi

    log_info "Security groups deleted ✓"
}

delete_key_pair() {
    log_info "Deleting key pair..."

    # Delete from AWS
    if aws ec2 describe-key-pairs --key-names "$KEY_PAIR_NAME" --region "$AWS_REGION" &> /dev/null; then
        aws ec2 delete-key-pair \
            --key-name "$KEY_PAIR_NAME" \
            --region "$AWS_REGION"

        log_info "Key pair deleted from AWS ✓"
    else
        log_warn "Key pair not found in AWS. Skipping."
    fi

    # Delete local file
    if [ -f "${KEY_PAIR_NAME}.pem" ]; then
        rm -f "${KEY_PAIR_NAME}.pem"
        log_info "Local key file deleted ✓"
    fi
}

cleanup_local_files() {
    log_info "Cleaning up local files..."

    if [ -f "deployment-info.txt" ]; then
        rm -f "deployment-info.txt"
        log_info "Removed deployment-info.txt"
    fi

    log_info "Local cleanup complete ✓"
}

print_summary() {
    echo ""
    echo "=========================================="
    echo "  ✅ Teardown Complete"
    echo "=========================================="
    echo ""
    echo "All AWS resources have been deleted:"
    echo "  - EC2 instance"
    echo "  - RDS database"
    echo "  - Security groups"
    echo "  - Key pair"
    echo ""
    echo "Your AWS account is now clean."
    echo ""
    echo "=========================================="
}

main() {
    log_info "Starting AWS teardown for Trial Issue Log API"
    log_info "Region: $AWS_REGION"

    confirm_teardown
    terminate_ec2_instance
    delete_rds_instance
    delete_security_groups
    delete_key_pair
    cleanup_local_files
    print_summary
}

main
